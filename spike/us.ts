// Tests 4 and 5, measured from the US, so our own internet connection doesn't count. Usage: bun spike/us.ts us [singles] [crowds, e.g. 19,19,40]
// This Mac only sends small requests. A helper computer plays every visitor, and Daytona's own clock says when each start was asked for.
// "seen" counts our own connection's delay too, so it can only look worse than the real app. Nothing is taken out: a machine's own
// updated_at looks like the moment it woke, but it isn't. Trusting it once hid a 40 s line.
import { JACKET, PHOTO, SAIL } from "../lessons/old-photo";
import { api, ARCH, explain, imageHome, LABELS, limit, machine, passing, pct, region, remove, run, save, screenshot, sleep, start, tool, waitFor, type Machine } from "./daytona";
import { SIZE, spend } from "./spend";
import { viewAddress } from "./view";

const singles = Number(process.argv[3] ?? 20), crowds = (process.argv[4] ?? "19,19,40").split(",").map(Number).filter(Boolean);
const CONNECT = 1500; // a visitor 80 ms away needs up to this much longer than the helper to connect and load the picture
const VISITOR_TRIP = 80;
// LESSON=1 uses the moment teacher.ts saved, and the lesson's own clicks on the photo: the sail, then the red jacket. Without it, GIMP's Colors menu.
const lesson = process.env.LESSON === "1", clicksAt = lesson ? `${SAIL} ${[PHOTO.x, PHOTO.y, PHOTO.x + PHOTO.w, PHOTO.y + PHOTO.h]} ${JACKET}` : "";
const { snapshot } = await Bun.file(`${import.meta.dir}/results/${lesson ? "turn" : "base"}-${region}.json`).json();
type Row = Record<string, any>;
let helper: Machine | undefined;
const rows: Row[] = [];
let pictured = false;

const order = (path: string, seconds: number, body: object) => spend(seconds, () => api("POST", path, {
  region_id: region, labels: LABELS, idempotency_key: crypto.randomUUID(), wait_seconds: 0, lifecycle_policy: { timeout_seconds: seconds, on_timeout: "delete" }, ...body,
}));

/** One request at a time asks the helper for all its answers. One per visitor choked the helper: with 40 of them it ran 40 s behind. */
const answers = new Map<string, Row>();
let asking = true;
async function collect() {
  while (asking) {
    const r = await run(helper!, "cd /tmp/done && for f in *; do case $f in *.part|'*') ;; *) echo \"$f $(cat $f)\"; rm $f;; esac; done").catch(() => ({ out: "" }));
    for (const line of r.out.split("\n")) { const at = line.indexOf(" "); if (at > 0) answers.set(line.slice(0, at), JSON.parse(line.slice(at + 1))); }
    await sleep(700);
  }
}

async function visitor(kind: string) {
  const row: Row = { kind };
  let m: Machine | undefined;
  try {
    const op = await order("/sandboxes/from-snapshot", 300, { snapshot });
    m = machine(op);
    // Knock once the machine is awake: Daytona's door holds an early knock for 2 s and then refuses it. EARLY=1 knocks at once.
    const knock = (a: string) => run(helper!, `echo '${a}' > /tmp/jobs/${m!.id}.part && mv /tmp/jobs/${m!.id}.part /tmp/jobs/${m!.id}`);
    const awake = waitFor(`/sandboxes/${m.id}`, "running"), address = viewAddress(m);
    if (process.env.EARLY) await knock(await address);
    const on = await awake, told = Date.now();
    row.addressMs = await address.then(() => Date.now() - told); // 0 when the pass was there before the machine woke up
    if (!process.env.EARLY) await knock(await address);
    row.knockMs = Date.now() - told - row.addressMs;
    row.created = Date.parse(on.created_at);
    row.place = on.region_id;
    for (const end = Date.now() + 75_000; !answers.has(m.id); await sleep(200)) if (Date.now() > end) throw new Error("the helper never answered");
    Object.assign(row, answers.get(m.id));
    if (row.answerError && !pictured) { pictured = true; await Bun.write(`${import.meta.dir}/results/us-no-answer.png`, await screenshot(m)); } // see for ourselves, once
    if (row.seen) { row.awakeMs = row.asked - row.created; row.seenMs = row.seen - row.created; }
  } catch (e) { row.error = explain(e); row.busy = passing(e); } finally { if (m) await remove(m); }
  rows.push(row);
}

try {
  const built = await Bun.build({ entrypoints: [`${import.meta.dir}/probe.ts`], target: "node", minify: true });
  // Daytona's plain computer has no Node. Built once, then reused until clean.ts --old.
  const image = `your-turn-desk-helper-${region}`;
  const known = (await api("GET", "/images/search?limit=100")).images.find((x: any) => x.name === image && x.status === "ready");
  if (!known) await waitFor(`/images/${(await api("POST", "/images", { name: image, region_id: imageHome, cpu_arch: ARCH, dockerfile: "FROM node:24-slim\n" })).id}`, "ready", 5 * 60_000);
  helper = machine(await order("/sandboxes", 1200, { image, cpu_arch: ARCH, cpu: 1, cores_max: SIZE[1], memory_mib: 1024, memory_max_mib: SIZE[3], network_policy: { allow_domains: ["*.daytona.app", "*.daytonaproxy03.net"] } }));
  await waitFor(`/sandboxes/${helper.id}`, "running");
  const code = Buffer.from(await built.outputs[0].text()).toString("base64");
  const ready = await run(helper, `echo ${code} | base64 -d > /tmp/probe.mjs; node -v; node -e 'console.log(typeof WebSocket)'`);
  if (!ready.out.includes("function")) throw new Error(`the helper computer has no usable node: ${ready.out.slice(0, 200)}`);
  await start(helper, `exec node /tmp/probe.mjs ${clicksAt} > /tmp/probe.log 2>&1`);

  void collect();
  const going: Promise<void>[] = [];
  for (let i = 0; i < singles; i++) { going.push(visitor("single")); await sleep(2000); }
  await Promise.all(going);
  for (const [n, size] of crowds.entries()) await Promise.all(Array.from({ length: size }, () => visitor(`crowd ${n + 1} of ${size}`)));
} finally { asking = false; if (helper) await remove(helper); }

const good = rows.filter((r) => r.seenMs), bad = rows.filter((r) => !r.seenMs), median = (xs: number[]) => (xs.length ? Math.round(pct(xs, 50)) : null), p95 = (xs: number[]) => (xs.length ? Math.round(pct(xs, 95)) : null);
const part = (rs: Row[]) => ({ visitors: rs.length, awakeMs: [median(rs.map((r) => r.awakeMs)), p95(rs.map((r) => r.awakeMs))], seenMs: [median(rs.map((r) => r.seenMs)), p95(rs.map((r) => r.seenMs))], worstSeenMs: rs.length ? Math.max(...rs.map((r) => r.seenMs)) : null });
const kinds = Object.fromEntries([...new Set(rows.map((r) => r.kind))].map((k) => { const rs = good.filter((r) => r.kind === k); return [k, { ...part(rs), inTime: `${rs.filter((r) => r.seenMs + CONNECT <= 12_000).length} of ${rows.filter((r) => r.kind === k).length}` }]; }));
// How far apart a crowd's starts were asked for. Over about 2 s it was not really a crowd.
for (const [k, v] of Object.entries(kinds)) { const at = rows.filter((r) => r.kind === k && r.created).map((r) => r.created); (v as Row).arrivedWithinMs = Math.max(...at) - Math.min(...at); }
const all = part(good), failed = bad.filter((r) => !r.busy).length, clicks = good.map((r) => (r.firstAnswer === undefined ? Infinity : r.firstAnswer + VISITOR_TRIP)), again = good.filter((r) => r.secondAnswer).map((r) => r.secondAnswer + VISITOR_TRIP);
const share = (ms: number) => Math.round((100 * clicks.filter((c) => c < ms).length) / (clicks.length || 1));
const s95 = all.seenMs[1];
const summary = {
  region, clicked: lesson ? "the sail, then the jacket" : "a menu", kinds, busy: bad.length - failed, failed,
  start: s95 === null || failed > rows.length * 0.03 || s95 > 10_500 ? "STOP" : s95 <= 4500 && failed <= rows.length * 0.01 ? "PASS" : "IN BETWEEN: the app must start computers earlier",
  startMedianAndP95Ms: all.seenMs,
  click: share(500) >= 95 ? "PASS" : share(1000) < 95 ? "SLOW" : "IN BETWEEN", clicksUnderHalfSecond: `${share(500)}%`, clicksUnderOneSecond: `${share(1000)}%`,
  clickMedianMs: median(clicks), secondClickMedianMs: median(again), noAnswer: good.filter((r) => r.answerError).length, requestLimit: limit.max,
};
await save(`us-${region}${lesson ? "-lesson" : ""}`, { ...summary, rows });
console.log(JSON.stringify(summary, null, 1));
for (const r of bad.slice(0, 5)) console.log("failed:", r.kind, r.error);
