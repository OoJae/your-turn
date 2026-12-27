// Films a lesson on a real cloud computer, then saves that same computer as the visitors' starting point, so film and computer match exactly.
// Every film gets a name of its own in Convex, so whoever still has the old page open keeps the computer that belongs to it. Nothing is deleted here.
import { mkdir } from "node:fs/promises";
import { PNG } from "pngjs";
import type { Step } from "../lessons/old-photo";
import { api, desktopReady, get, put, region, remove, restore, run, save, screenshot, sleep, waitFor, type Machine } from "../spike/daytona";
import { openView } from "../spike/view";
import { difference, SAME, type Pixels } from "../src/live/compare";
import { lastPicture } from "./webp";

export const out = `${import.meta.dir}/../public/film`, tests = `${import.meta.dir}/pictures`, results = `${import.meta.dir}/../spike/results`; // `tests`: only the pretend computer needs these

/** Watches the live screen for a while. False if it was cut off. */
async function watch(m: Machine, seconds: number) {
  const view = await openView(m), until = Date.now() + seconds * 1000;
  try { while (Date.now() < until) { await view.ping(); await sleep(250); } return true; } catch { return false; } finally { view.close(); }
}
export const pixels = (picture: Buffer): Pixels => { const { data, width, height } = PNG.sync.read(picture); return { data: new Uint8ClampedArray(data), width, height }; };
export const sure = (is: boolean, what: string) => { if (!is) throw new Error(`the page would misread this lesson: ${what}`); };

const bytes = async (file: string) => Buffer.from(await Bun.file(file).bytes());
export type Rolled = { name: string; slug: string; snapshot: string; snapshotId: string; image: string; plan: Buffer; data: Buffer; last: Pixels };
/** `kind` names the lesson's computers: "" for the photo, "-list" for the list, "-poster" for the poster. `prepare`: something to do on the computer after the filming, that nobody may see.
 *  AGAIN=1 takes the last film instead of making one, if the internet dropped after it was done. */
export async function roll(kind: string, name: string, stages: Record<string, Step[]>, prepare?: (m: Machine) => Promise<unknown>): Promise<Rolled> {
  if (process.argv[2]?.startsWith("-") !== false) throw new Error("say where to film, for example: us"); // so that no stray word starts a computer
  const kept = `${results}/rolled${kind}`; if (process.env.AGAIN) { const [words, plan, data] = await Promise.all([Bun.file(`${kept}.json`).json(), bytes(`${kept}-plan.json`), bytes(`${kept}.bin`)]), film = JSON.parse(plan.toString()); return { ...words, plan, data, last: { ...film, data: new Uint8ClampedArray(await lastPicture(film, data)) } }; }
  const { snapshot: base, image } = await Bun.file(`${results}/base${kind}-${region}.json`).json(), stamp = Date.now(), slug = `${name}-${stamp}`;
  await Promise.all([out, tests].map((d) => mkdir(d, { recursive: true })));

  const m = await restore(base, 600);
  let snapshot = "", snapshotId = "", plan: Buffer, data: Buffer, last: Pixels;
  try {
    await desktopReady(m);
    await put(m, "/tmp/film/hand.py", await Bun.file(`${import.meta.dir}/../spike/hand.py`).text());
    await put(m, "/tmp/film/film.py", await Bun.file(`${import.meta.dir}/../machine/film.py`).text());
    await put(m, "/tmp/film/stages.json", JSON.stringify({ open: [["wait", 0.2]] as Step[], ...stages }));
    let r = await run(m, `cd /tmp/film && (python3 film.py stages.json ${name} > log 2>&1; echo $? > done)`, 50_000);
    for (let i = 0; !r.done && i < 90; i++) { await sleep(1000); r = await run(m, "[ -f /tmp/film/done ]"); if (r.code) r.done = false; }
    const log = (await run(m, "cat /tmp/film/log /tmp/film/done")).out;
    console.log(log.trim());
    if (!log.trim().endsWith("\n0")) throw new Error("the filming failed");
    [plan, data] = await Promise.all([get(m, `/tmp/film/${name}.json`), get(m, `/tmp/film/${name}.bin`)]);

    // Put the film together the way the page does, and compare its last picture with the computer.
    const film = JSON.parse(plan.toString()); last = { ...film, data: new Uint8ClampedArray(await lastPicture(film, data)) };
    await prepare?.(m);
    const differs = difference(last, pixels(await screenshot(m)));
    console.log(`the film's last picture differs from the computer in ${(differs * 100).toFixed(3)}% of the dots`);
    if (differs > SAME) throw new Error("film and computer don't match");

    await run(m, "rm -rf /tmp/film");
    const s = await api("POST", `/sandboxes/${m.id}/snapshots`, { name: `your-turn-s0-turn${kind}-${region}-${stamp}` });
    snapshot = (await waitFor(`/snapshots/${s.id}`, "ready", 120_000)).name ?? s.name; snapshotId = s.id;
  } finally { await remove(m); }

  // No visitor gets this computer before three copies of it were watched for 40 seconds without a break.
  // And each must still look like the film then. A program may repaint its buttons a moment after it was compared, and the page would turn away every such computer.
  const copies = await Promise.all([1, 2, 3].map(async () => { const v = await restore(snapshot, 200); try { await desktopReady(v); return { held: await watch(v, 40), far: difference(last, pixels(await screenshot(v))) }; } finally { await remove(v); } })), steady = copies.map((c) => c.held), far = Math.max(...copies.map((c) => c.far));
  console.log("watched for 40 s:", steady.map((s) => (s ? "steady" : "CUT OFF")).join(", "));
  console.log(`the saved computers differ from the film in ${(far * 100).toFixed(3)}% of the dots`); if (far > SAME) throw new Error("the saved computers don't look like the film");
  if (steady.includes(false)) throw new Error("the live screen isn't steady, so visitors keep the old computer");
  await Promise.all([Bun.write(`${kept}.json`, JSON.stringify({ name, slug, snapshot, snapshotId, image })), Bun.write(`${kept}-plan.json`, plan), Bun.write(`${kept}.bin`, data)]);
  return { name, slug, snapshot, snapshotId, image, plan, data, last };
}

/** Tells Convex's test copy about the new computer (`bun run online` tells the live one). Then everything that belongs to this film changes together, or not at all. */
export async function release(kind: string, title: string, { name, slug, snapshot, snapshotId, image, plan, data }: Rolled, pictures: () => Promise<unknown>) {
  if (process.env.CONVEX_DEPLOYMENT) {
    const p = Bun.spawn(["bunx", "convex", "run", "visits:publish", JSON.stringify({ slug, title, snapshot })], { stdout: "inherit", stderr: "inherit" });
    if (await p.exited) throw new Error("Convex was not told about the new computer, so the old film stays. If you changed the lesson, film it again before `bun run online`");
  }
  await pictures();
  await Bun.write(`${out}/${name}.bin`, data); await Bun.write(`${out}/${name}.json`, JSON.stringify({ lesson: slug, ...JSON.parse(plan.toString()) }));
  await save(`turn${kind}-${region}`, { region, persistent: false, slug, snapshot, snapshotId, image });
  console.log(`filmed. This Mac's page now starts from ${snapshot}. Older saved computers are still there: bun spike/clean.ts --old lists them.`);
}
