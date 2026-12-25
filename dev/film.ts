// Films the lesson on a real cloud computer, then saves that same computer as the visitors' starting point, so film and computer match exactly.
// Then plays two visitors, to record what each click and each undo really does, and a third one with a photo of their own.
// Every film gets a name of its own in Convex, so whoever still has the old page open keeps the computer that belongs to it. Nothing is deleted here.
// Usage: bun dev/film.ts us     Costs three or four cents of free credit.
import { mkdir } from "node:fs/promises";
import { PNG } from "pngjs";
import { CANVAS, FILMED, LEVELS, OK, GREY, ownStages, SAIL, sailColour, STAGES, UNDO, UNDONE, WHITE, type Step } from "../lessons/old-photo";
import { api, desktopReady, get, put, region, remove, restore, run, save, screenshot, sleep, waitFor, type Machine } from "../spike/daytona";
import { act } from "../spike/lesson";
import { openView, viewAddress } from "../spike/view";
import { alike, colourAt, difference, part, SAME, type Pixels } from "../src/live/compare";
import { Darkroom } from "../src/own/darkroom";
import { moved, tone } from "../src/own/words";
import { boxOpen, signsFrom, undoneSteps } from "../src/player/signs";
import { lastPicture, pack, packSigns } from "./webp";

const out = `${import.meta.dir}/../public/film`, tests = `${import.meta.dir}/pictures`, results = `${import.meta.dir}/../spike/results`; // `tests`: only the pretend computer needs these
if (process.argv[2]?.startsWith("-") !== false) throw new Error("say where to film: bun dev/film.ts us"); // so that no stray word starts a computer
const { snapshot: base, image } = await Bun.file(`${results}/base-${region}.json`).json(), stamp = Date.now(), slug = `old-photo-${stamp}`;
await Promise.all([out, tests].map((d) => mkdir(d, { recursive: true })));

/** Watches the live screen for a while. False if it was cut off. */
async function watch(m: Machine, seconds: number) {
  const view = await openView(m), until = Date.now() + seconds * 1000;
  try { while (Date.now() < until) { await view.ping(); await sleep(250); } return true; } catch { return false; } finally { view.close(); }
}

const m = await restore(base, 600);
let snapshot = "", snapshotId = "", plan: Buffer, data: Buffer;
try {
  await desktopReady(m);
  await put(m, "/tmp/film/hand.py", await Bun.file(`${import.meta.dir}/../spike/hand.py`).text());
  await put(m, "/tmp/film/film.py", await Bun.file(`${import.meta.dir}/../machine/film.py`).text());
  await put(m, "/tmp/film/stages.json", JSON.stringify({ open: [["wait", 0.2]] as Step[], ...STAGES }));
  let r = await run(m, "cd /tmp/film && (python3 film.py stages.json old-photo > log 2>&1; echo $? > done)", 50_000);
  for (let i = 0; !r.done && i < 90; i++) { await sleep(1000); r = await run(m, "[ -f /tmp/film/done ]"); if (r.code) r.done = false; }
  const log = (await run(m, "cat /tmp/film/log /tmp/film/done")).out;
  console.log(log.trim());
  if (!log.trim().endsWith("\n0")) throw new Error("the filming failed");
  [plan, data] = await Promise.all([get(m, "/tmp/film/old-photo.json"), get(m, "/tmp/film/old-photo.bin")]);

  // Put the film together the way the page does, and compare its last picture with the computer.
  const now = PNG.sync.read(await screenshot(m)), film = JSON.parse(plan.toString()), last = await lastPicture(film, data);
  const differs = difference({ ...film, data: new Uint8ClampedArray(last) }, { ...now, data: new Uint8ClampedArray(now.data) });
  console.log(`the film's last picture differs from the computer in ${(differs * 100).toFixed(3)}% of the dots`);
  if (differs > SAME) throw new Error("film and computer don't match");

  await run(m, "rm -rf /tmp/film");
  const s = await api("POST", `/sandboxes/${m.id}/snapshots`, { name: `your-turn-s0-turn-${region}-${stamp}` });
  snapshot = (await waitFor(`/snapshots/${s.id}`, "ready", 120_000)).name ?? s.name; snapshotId = s.id;
} finally { await remove(m); }

// No visitor gets this computer before three copies of it were watched for 40 seconds without a break.
const steady = await Promise.all([1, 2, 3].map(async () => { const v = await restore(snapshot, 200); try { await desktopReady(v); return await watch(v, 40); } finally { await remove(v); } }));
console.log("watched for 40 s:", steady.map((s) => (s ? "steady" : "CUT OFF")).join(", "));
if (steady.includes(false)) throw new Error("the live screen isn't steady, so visitors keep the old computer");

const sure = (is: boolean, what: string) => { if (!is) throw new Error(`the page would misread this lesson: ${what}`); };
const seen: Record<string, Pixels> = {}, files: [name: string, picture: Buffer][] = [], places = Object.keys(FILMED) as Array<keyof typeof FILMED>;
/** A photo of their own: in through the door, the teacher's steps, the click, OK, one step back, the steps and the click again, and out. Then once more, into a GIMP that has to start again. */
async function theirPhoto() {
  const v = await restore(snapshot, 300), photo = await Bun.file(`${out}/photo.jpg`).bytes(), took: string[] = [];
  try {
    await desktopReady(v);
    const room = new Darkroom(await viewAddress(v)); let from = Date.now(), fresh = false;
    const next = (what: string) => { took.push(`${what} ${((Date.now() - from) / 1000).toFixed(1)} s`); from = Date.now(); };
    await room.job({ do: "open" }, photo, (said) => { fresh ||= !!said.fresh; }); next("open"); sure(!fresh, "GIMP had to start again for a visitor's photo");
    const colours = async () => { const { data, width, height } = PNG.sync.read(await screenshot(v)), p = { data: new Uint8ClampedArray(data), width, height }; return tone(p, colourAt(p, GREY, 2)); };
    await room.job({ do: "play", stages: ownStages(WHITE) }); next("the teacher's steps"); const pink = await colours();
    await act(v, ["click", ...SAIL], ["wait", 1.2], ["click", ...OK], ["wait", 1.5]); const kept = await colours();
    await room.job({ do: "play", stages: { first: UNDO, ...ownStages(WHITE) } }); const again = await colours();
    sure(moved(pink, kept) > 10 && moved(pink, again) < 1.5, `one step back doesn't work on a photo of their own: ${[pink, kept, again].map((t) => t.map(Math.round)).join(" / ")}`);
    await act(v, ["click", ...SAIL], ["wait", 1.2], ["drag", LEVELS.x + 260, LEVELS.y + 13, LEVELS.x + 260, 520], ["wait", 0.5]); from = Date.now(); // the box is halfway off the screen now, and its OK with it
    const { body, took: inside } = await room.job({ do: "save" }); next(`save (${inside} s of it in the computer)`);
    const file = `${results}/own-photo.jpg`; await Bun.write(file, body!); await Bun.$`sips -s format png ${file} --out ${file}.png`.quiet();
    const is = PNG.sync.read(Buffer.from(await Bun.file(`${file}.png`).bytes())), at = (Math.round(is.height * 0.3) * is.width + Math.round(is.width * 0.35)) * 4, [r, g, b] = is.data.subarray(at, at + 3); await Bun.$`rm ${file}.png`;
    sure(is.width === 960 && Math.max(r, g, b) - Math.min(r, g, b) < 16, `the photo came back with a sail of ${[r, g, b]}, ${is.width} dots wide`);
    await room.job({ do: "open", fresh: true }, photo, (said) => { fresh ||= !!said.fresh; }); next("open in a fresh GIMP"); sure(fresh, "nobody hears that GIMP starts again"); room.close();
  } finally { await remove(v); }
  console.log("a photo of their own:", took.join(", "));
}
await Promise.all([theirPhoto(), ...[places.slice(0, 3), places.slice(3)].map(async (mine, second) => {
  const v = await restore(snapshot, 600);
  const look = async (name: string) => { const picture = await screenshot(v), p = PNG.sync.read(picture); files.push([name, picture]); seen[name] = { ...p, data: new Uint8ClampedArray(p.data) }; };
  try {
    await desktopReady(v);
    for (const place of mine) { await act(v, ["click", ...FILMED[place]], ["wait", 1.2]); await look(place); }
    if (second) { await act(v, ["drag", LEVELS.x + 260, LEVELS.y + 13, LEVELS.x - 330, LEVELS.y + 40], ["move", 640, 690], ["wait", 0.8]); return await look("drag"); }
    await act(v, ["click", ...SAIL], ["wait", 1.2], ["click", ...OK], ["wait", 1.5], ["move", 640, 690], ["wait", 0.8]); // away, or GIMP shows a hint beside the mouse
    await look("ok");
    for (let i = 1; i <= UNDONE.length; i++) { await act(v, ["key", "ctrl+z"], ["wait", 0.9]); await look(i < UNDONE.length ? `undo${i}` : "undo"); }
    await act(v, ...UNDONE.flatMap((): Step[] => [["key", "ctrl+y"], ["wait", 0.5]]), ["wait", 0.5]); await look("redo");
  } finally { await remove(v); }
})]);
// The page's own rules must hold on these pictures, or the teacher would say the wrong things.
const colours = Object.fromEntries(places.map((p) => [p, sailColour(colourAt(seen[p], SAIL))])), undos = UNDONE.map((_, i) => (i < UNDONE.length - 1 ? `undo${i + 1}` : "undo")), signs = signsFrom(seen.ok, undos.map((n) => seen[n]));
console.log("what a click does to the sail:", colours);
sure(colours.sail === "white" && colours.jacket === "green", "the sail or the jacket has the wrong effect");
sure([...places, "drag"].every((n) => boxOpen(seen[n], signs)) && [...undos, "redo"].every((n) => !boxOpen(seen[n], signs)), "the tool's name doesn't tell whether the Levels box is open");
sure(undos.every((n, i) => undoneSteps(seen[n], signs) === i + 1) && [...places, "ok", "redo"].every((n) => !undoneSteps(seen[n], signs)), "it can't tell the undone steps apart");
sure(alike(seen.redo, part(seen.ok, CANVAS), CANVAS), "doing it all again doesn't end where it began");
if (process.env.CONVEX_DEPLOYMENT) { // the test copy. `bun run online` tells the live one.
  const p = Bun.spawn(["bunx", "convex", "run", "lessons:publish", JSON.stringify({ slug, title: "Bring back an old photo", snapshot })], { stdout: "inherit", stderr: "inherit" });
  if (await p.exited) throw new Error("Convex was not told about the new computer, so the old film stays. If you changed the lesson, film it again before `bun run online`");
}
// Everything that belongs to this film changes together, or not at all.
await Promise.all([packSigns(signs, out), ...files.filter(([n]) => n !== "redo").map(([n, picture]) => pack(picture, `${n in FILMED ? out : tests}/after-${n}.webp`))]);
await Bun.write(`${out}/old-photo.bin`, data); await Bun.write(`${out}/old-photo.json`, JSON.stringify({ lesson: slug, ...JSON.parse(plan.toString()) }));
await save(`turn-${region}`, { region, persistent: false, slug, snapshot, snapshotId, image });
console.log(`filmed. This Mac's page now starts from ${snapshot}. Older saved computers are still there: bun spike/clean.ts --old lists them.`);
