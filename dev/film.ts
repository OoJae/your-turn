// Films the photo lesson (dev/roll.ts), then plays two visitors, to record what each click and each undo really does, and a third one with a photo of their own.
// Usage: bun dev/film.ts us     Costs three or four cents of free credit.
import { CANVAS, FILMED, LEVELS, OK, GREY, ownStages, SAIL, sailColour, STAGES, UNDO, UNDONE, WHITE, type Step } from "../lessons/old-photo";
import { desktopReady, remove, restore, screenshot } from "../spike/daytona";
import { act } from "../spike/lesson";
import { viewAddress } from "../spike/view";
import { alike, colourAt, part, type Pixels } from "../src/live/compare";
import { Darkroom } from "../src/photo/own/darkroom";
import { moved, tone } from "../src/photo/own/words";
import { boxOpen, signsFrom, undoneSteps } from "../src/photo/signs";
import { out, pixels, release, results, roll, sure, tests } from "./roll";
import { pack, packSigns } from "./webp";

const film = await roll("", "old-photo", STAGES), { snapshot } = film;
const seen: Record<string, Pixels> = {}, files: [name: string, picture: Buffer][] = [], places = Object.keys(FILMED) as Array<keyof typeof FILMED>;
/** A photo of their own: in through the door, the teacher's steps, the click, OK, one step back, the steps and the click again, and out. Then once more, into a GIMP that has to start again. */
async function theirPhoto() {
  const v = await restore(snapshot, 300), photo = await Bun.file(`${out}/photo.jpg`).bytes(), took: string[] = [];
  try {
    await desktopReady(v);
    const room = new Darkroom(await viewAddress(v)); let from = Date.now(), fresh = false;
    const next = (what: string) => { took.push(`${what} ${((Date.now() - from) / 1000).toFixed(1)} s`); from = Date.now(); };
    await room.job({ do: "open" }, photo, (said) => { fresh ||= !!said.fresh; }); next("open"); sure(!fresh, "GIMP had to start again for a visitor's photo");
    const colours = async () => { const p = pixels(await screenshot(v)); return tone(p, colourAt(p, GREY, 2)); };
    await room.job({ do: "play", stages: ownStages(WHITE) }); next("the teacher's steps"); const pink = await colours();
    await act(v, ["click", ...SAIL], ["wait", 1.2], ["click", ...OK], ["wait", 1.5]); const kept = await colours();
    await room.job({ do: "play", stages: { first: UNDO, ...ownStages(WHITE) } }); const again = await colours();
    sure(moved(pink, kept) > 10 && moved(pink, again) < 1.5, `one step back doesn't work on a photo of their own: ${[pink, kept, again].map((t) => t.map(Math.round)).join(" / ")}`);
    await act(v, ["click", ...SAIL], ["wait", 1.2], ["drag", LEVELS.x + 260, LEVELS.y + 13, LEVELS.x + 260, 520], ["wait", 0.5]); from = Date.now(); // the box is halfway off the screen now, and its OK with it
    const { body, took: inside } = await room.job({ do: "save" }); next(`save (${inside} s of it in the computer)`);
    const file = `${results}/own-photo.jpg`; await Bun.write(file, body!); await Bun.$`sips -s format png ${file} --out ${file}.png`.quiet();
    const is = pixels(Buffer.from(await Bun.file(`${file}.png`).bytes())), at = (Math.round(is.height * 0.3) * is.width + Math.round(is.width * 0.35)) * 4, [r, g, b] = is.data.subarray(at, at + 3); await Bun.$`rm ${file}.png`;
    sure(is.width === 960 && Math.max(r, g, b) - Math.min(r, g, b) < 16, `the photo came back with a sail of ${[r, g, b]}, ${is.width} dots wide`);
    await room.job({ do: "open", fresh: true }, photo, (said) => { fresh ||= !!said.fresh; }); next("open in a fresh GIMP"); sure(fresh, "nobody hears that GIMP starts again"); room.close();
  } finally { await remove(v); }
  console.log("a photo of their own:", took.join(", "));
}
await Promise.all([theirPhoto(), ...[places.slice(0, 3), places.slice(3)].map(async (mine, second) => {
  const v = await restore(snapshot, 600);
  const look = async (name: string) => { const picture = await screenshot(v); files.push([name, picture]); seen[name] = pixels(picture); };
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
await release("", "Bring back an old photo", film, () => Promise.all([packSigns(signs, out), ...files.filter(([n]) => n !== "redo").map(([n, picture]) => pack(picture, `${n in FILMED ? out : tests}/after-${n}.webp`))]));
