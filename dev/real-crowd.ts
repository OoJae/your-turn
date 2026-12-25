// A crowd on real computers, through the real Convex. Usage: bun dev/real-crowd.ts us [visitors] [how many vanish without a word]
// Costs free credit: about 0.15 cents a visitor, 0.25 for one who vanishes, and half a cent for the helper computer in the US that plays them all.
// PRETEND=1 rehearses the same thing on this Mac with pretend computers, for free (PRETEND_SCREEN must be set, and `bun run pretend` running).
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { PNG } from "pngjs";
import { RATE } from "../convex/budget";
import { api, ARCH, get, LABELS, machine, pct, put, region, remove, run, save, sleep, start, waitFor, type Machine } from "../spike/daytona";
import { SIZE, spend } from "../spike/spend";
import { SAME } from "../src/live/compare";
import { filmed } from "./webp";
import type { Row } from "./real-visitors";

const clock: [string, number][] = [["", performance.now()]], lap = (what: string) => clock.push([what, performance.now()]);
const many = Number(process.argv[3] ?? 19), vanishing = Number(process.argv[4] ?? Math.min(2, many - 1)), rehearsal = process.env.PRETEND === "1";
const url = process.env.VITE_CONVEX_URL!, host = new URL(url).hostname, dir = await mkdtemp(`${tmpdir()}/crowd-`), results = `${import.meta.dir}/../spike/results`;
const cli = (...args: string[]) => ["node", `${import.meta.dir}/../node_modules/convex/bin/main.js`, ...args];
/** Tries again when the line is bad. Our own connection may not spoil a run that is already paid for. */
async function again<T>(what: () => Promise<T>): Promise<T> { for (let i = 0; ; i++) try { return await what(); } catch (e) { if (i > 3) throw e; await sleep(1500); } }
/** Asks the convex command. "Nothing there" only counts if the command itself went well. */
const ask = (...args: string[]) => again(async () => {
  const p = Bun.spawn(cli(...args), { stderr: "ignore" }), said = await new Response(p.stdout).text();
  if (await p.exited) throw new Error(`Convex gave no answer to: ${args.slice(0, 2).join(" ")}`);
  return said.trim();
});
const table = async (name: string): Promise<any[]> => (await ask("data", name, "--limit", "1000", "--format", "jsonl")).split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l));
const stop = (why: string): never => { console.error(why); process.exit(1); };

// Nothing starts unless we know which kind of computer Convex hands out, and that nobody is inside.
if (!(many >= 1 && many <= 35 && vanishing >= 0 && vanishing < many)) stop("1 to 35 visitors, and at least one of them has to stay.");
const VISITORS = `/sandboxes/search?limit=100&labels=${encodeURIComponent(JSON.stringify({ project: "your-turn", purpose: "visitor" }))}`;
const alive = async () => ((await api("GET", VISITORS)).sandboxes as { id: string; status: string; created_at: string; region_id: string }[]).filter((s) => !/delet/.test(s.status));
const [screen, seats, [pot], earlier] = await Promise.all([ask("env", "get", "PRETEND_SCREEN"), table("seats"), table("pots"), rehearsal ? [] : alive()]);
if (rehearsal !== screen.startsWith("ws://127.0.0.1")) stop(rehearsal ? "Convex hands out real computers. Set PRETEND_SCREEN to rehearse." : "Convex hands out pretend computers. Remove PRETEND_SCREEN first.");
if (seats.length || earlier.length) stop("Somebody is inside a computer. Try again when they are done.");

const built = await Bun.build({ entrypoints: [`${import.meta.dir}/real-visitors.ts`], target: "node", minify: true });
if (!built.success) stop(built.logs.join("\n"));
const program = new Uint8Array(await built.outputs[0].arrayBuffer()), film = PNG.sync.write(Object.assign(new PNG({ width: 1280, height: 720 }), { data: await filmed() }));

// Convex's own log, to count clashes and errors.
const log = Bun.spawn(cli("logs", "--jsonl", "--success"), { stdout: Bun.file(`${dir}/log`), stderr: "ignore" });
process.on("exit", () => log.kill()); // however this ends
/** What Daytona's list says, asked again and again: which computers there were, how many at once, and when each was gone. */
const computers = new Map<string, { created: number; place: string; gone?: number }>();
let looking = !rehearsal, atOnce = 0;
const lookout = (async () => {
  while (looking) {
    const now = await alive().catch(() => undefined), at = Date.now();
    if (now) {
      for (const s of now) if (!computers.has(s.id)) computers.set(s.id, { created: Date.parse(s.created_at), place: s.region_id });
      for (const [id, c] of computers) if (now.some((s) => s.id === id)) c.gone = undefined; else c.gone ??= at;
      atOnce = Math.max(atOnce, now.filter((s) => s.status === "running").length);
    }
    await sleep(700);
  }
})();

for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, async () => { log.kill(); if (helper) await remove(helper); process.exit(1); });
let helper: Machine | undefined, played: { began: number; trips: number[]; rows: Row[] }, sheet: Promise<unknown>;
try {
  const [node, inside, args] = ["node", rehearsal ? dir : "/tmp/crowd", `${many} ${vanishing}`];
  const command = `${node} ${inside}/play.mjs ${url} ${inside}/film.png ${args} ${inside}/out`;
  if (rehearsal) {
    await Promise.all([Bun.write(`${dir}/play.mjs`, program), Bun.write(`${dir}/film.png`, film)]);
    lap("getting ready");
    const p = Bun.spawn(command.split(" "), { env: { ...process.env, ORIGIN: "http://localhost:5183" }, stdout: "inherit", stderr: "inherit" });
    if (await p.exited) throw new Error("the visitors' program failed");
  } else {
    helper = machine(await spend(300, () => api("POST", "/sandboxes", {
      region_id: region, labels: LABELS, idempotency_key: crypto.randomUUID(), wait_seconds: 3, lifecycle_policy: { timeout_seconds: 300, on_timeout: "delete" },
      image: `your-turn-desk-helper-${region}`, cpu_arch: ARCH, cpu: 1, cores_max: SIZE[1], memory_mib: 1024, memory_max_mib: SIZE[3],
      network_policy: { allow_domains: ["*.daytona.app", "*.daytonaproxy03.net", host, host.replace(/\.cloud$/, ".site")] },
    })));
    await waitFor(`/sandboxes/${helper.id}`, "running");
    await Promise.all([put(helper, `${inside}/play.mjs`, program), put(helper, `${inside}/film.png`, film)]);
    lap("getting ready");
    await start(helper, `${command} > ${inside}/said 2>&1; echo $? > ${inside}/ended`);
    let ended = "";
    for (const end = Date.now() + 150_000; !ended && Date.now() < end; await sleep(1000)) ended = (await run(helper, `cat ${inside}/ended 2>/dev/null`).catch(() => ({ out: "" }))).out.trim();
    if (ended !== "0") throw new Error(`the visitors' program ended with ${ended || "nothing"}: ${(await run(helper, `tail -c 600 ${inside}/said`)).out}`);
  }
  lap("the crowd");
  const fetched = (f: string) => (helper ? again(() => get(helper!, `${inside}/${f}`)) : readFile(`${dir}/${f}`));
  played = JSON.parse((await fetched("out.json")).toString());
  // The picture of all their screens is about 1 MB. It comes in while we wait for the computers of those who vanished.
  sheet = fetched("out.png").then((png) => Bun.write(`${results}/crowd-${rehearsal ? "rehearsal" : "real"}.png`, png)).catch((e) => console.error(`no picture of the screens: ${e.message}`))
    .finally(async () => { if (helper) await remove(helper); });
} catch (e) {
  looking = false; log.kill();
  console.error("The run broke off. Convex takes back the visitors' computers by itself within 80 seconds.");
  if (helper) await remove(helper);
  throw e;
}

// Those who vanished still hold a computer. Convex has to notice, and pay back what they didn't use.
const { began, trips, rows } = played, ours = new Map(rows.map((r) => [r.browser, r]));
let turns: any[] = [], left: any[] = [];
for (const end = began + 130_000; ;) {
  [turns, left] = await Promise.all([table("turns"), Promise.all([table("seats"), table("refunds")]).then((x) => x.flat())]);
  if ((!left.length && turns.filter((t) => ours.has(t.browser)).every((t) => t.state === "over" && !t.held) && [...computers.values()].every((c) => c.gone)) || Date.now() > end) break;
  await sleep(1500);
}
looking = false; await lookout; lap("the last computers");
const [[after], pulses, still] = await Promise.all([table("pots"), table("pulses"), rehearsal ? [] : alive()]);
await sleep(2000); log.kill(); await Promise.all([log.exited, sheet]); lap("the last answers and the picture");

const spread = (xs: (number | undefined)[]) => { const n = xs.filter((x) => x !== undefined); return n.length ? `${(pct(n, 50) / 1000).toFixed(2)} s middle, ${(Math.max(...n) / 1000).toFixed(2)} s slowest` : "nothing measured"; };
const tell = (name: string, ok: boolean, more = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${more ? `: ${more}` : ""}`); if (!ok) process.exitCode = 1; checks.push({ name, ok, more }); };
const checks: { name: string; ok: boolean; more: string }[] = [], staying = rows.filter((r) => r.kind !== "vanishes"), gone = rows.filter((r) => r.kind === "vanishes");
const mine = turns.filter((t) => ours.has(t.browser)), visitors = turns.filter((t) => !ours.has(t.browser) && t.changedAt > began - 5000);
const used = rows.reduce((n, r) => n + r.computers, 0), events = (await Bun.file(`${dir}/log`).text()).split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }), runs = events.filter((e) => e.kind === "Completion");

console.log(`\n${many} visitors, ${Math.round(pct(trips, 50))} ms from Convex and back. ${visitors.length ? `${visitors.length} other visitors came by at the same time.` : ""}`);
tell(`all ${many} get a computer`, rows.length === many && rows.every((r) => r.readyMs), `${rows.filter((r) => r.readyMs).length}, with ${used} computers started`);
tell("each has their own", new Set(rows.map((r) => r.number)).size === many && (rehearsal || (computers.size === used && atOnce >= many)), rehearsal ? "different numbers" : `different numbers, and Daytona counted ${atOnce} running at once`);
tell("all see their live screen within 12 s", rows.filter((r) => r.seenMs! <= 12_000).length === many, spread(rows.map((r) => r.seenMs)));
console.log(`      let in: ${spread(rows.map((r) => r.letInMs))}\n      computer theirs: ${spread(rows.map((r) => r.readyMs))}\n      from there to the live screen: ${spread(rows.map((r) => r.seenMs && r.readyMs && r.seenMs - r.readyMs))}`);
tell("every live screen matches the film", rows.filter((r) => r.differs! <= SAME).length === many, `at most ${(Math.max(...rows.map((r) => r.differs ?? 1)) * 100).toFixed(3)}% of the dots differ, ${SAME * 100}% allowed`);
const first = staying.flatMap((r) => r.answersMs.slice(0, 1)), clicks = staying.flatMap((r) => r.answersMs);
tell("every first click is answered", first.length === staying.length, `${spread(first)}, ${first.filter((ms) => ms < 500).length} of ${first.length} under half a second`);
tell("each photo turns the colour it should", staying.every((r) => r.colours.join() === (r.kind === "jacket" ? "green,white" : "white")), `${staying.filter((r) => r.kind === "sail").length} clicked the sail, ${staying.filter((r) => r.kind === "jacket").length} the red jacket and then the sail, ${clicks.length} clicks`);
tell("nobody is cut off in the first 15 s", staying.every((r) => r.watchedMs! >= 15_000), `slowest sign of life ${Math.max(...staying.map((r) => r.slowestPingMs ?? 0))} ms`);
if (!rehearsal) tell("a closed page frees its computer within 5 s", staying.every((r) => r.lastAnswerMs !== undefined && r.lastAnswerMs <= 5000), spread(staying.map((r) => r.lastAnswerMs)));
const silence = gone.map((r) => { const t = mine.find((x) => x.browser === r.browser), p = t && pulses.find((x) => x.turn === t._id); return t?.state === "over" && t.why === "left" && p ? t.changedAt - p.at : Infinity; });
if (gone.length) tell(`${gone.length} vanish without a word, and Convex notices within 80 s`, silence.every((ms) => ms <= 80_000), silence.map((ms) => `${Math.round(ms / 1000)} s`).join(", "));
tell("nothing is left running, held or owed", !still.length && !left.length && mine.length === many && mine.every((t) => t.state === "over" && !t.held), `${still.length} computers, ${left.length} places or refunds`);
const cost = [...mine, ...visitors].reduce((n, t) => n + (t.startedAt ? (Math.ceil((t.changedAt - t.startedAt) / 1000) + 5) * RATE : 0), 0), booked = (pot?.left ?? 60_000_000) - after.left;
tell("the ledger adds up", booked === cost || used > many, `${(booked / 10_000).toFixed(2)} cents booked, ${(cost / 10_000).toFixed(2)} worked out from the turns${used > many ? " (not counting computers that had to be replaced)" : ""}`);
// A clash that Convex didn't try again is an error like any other.
const clashes = runs.filter((e) => e.occInfo && e.willRetry).length, broken = runs.filter((e) => e.error && !e.willRetry), said = rows.flatMap((r) => [...r.errors, ...(r.failed ? [r.failed] : [])]);
tell("no errors, not in the pages and not in Convex", !broken.length && !said.length && runs.length > many, [...new Set([...broken.map((e) => `${e.identifier}: ${String(e.error).slice(0, 160)}`), ...said])].join(" | ") || `${runs.length} runs, ${clashes} clashes solved by trying again`);
const bring = runs.filter((e) => e.identifier === "daytona:bring").map((e) => e.executionTime * 1000);
const notes: string[] = events.flatMap((e) => e.logLines ?? []).filter((l) => /WARN|ERROR/.test(l.level)).map((l) => l.messages.join(" ").trim());
console.log(`      this run: ${clock.slice(1).map(([what, at], i) => `${what} ${Math.round((at - clock[i][1]) / 1000)} s`).join(", ")}`);
console.log(`      Daytona was busy, silent or refused: ${notes.length ? `${notes.length} times, for example ${notes[0].slice(0, 200)}` : "never"}`);
console.log(`      starting a computer, by Convex's own clock: ${spread(bring)}\n      knocks on the live screens' doors: ${rows.reduce((n, r) => n + r.knocks, 0)}${rows.some((r) => r.refusal) ? ` (${[...new Set(rows.flatMap((r) => r.refusal ?? []))].join(", ")})` : ""}`);
await save(`crowd-${rehearsal ? "rehearsal" : "real"}`, { visitors: many, vanishing, checks, began, trips, rows, computers: [...computers.values()], atOnce, silence, bookedMicroDollars: booked, clashes, runs: runs.length, bringMs: bring, notes });
await rm(dir, { recursive: true });
process.exit();
