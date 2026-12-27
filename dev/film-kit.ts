// Films a lesson that is a list of screens (dev/roll.ts). Then visitors go every way that the list names, on real computers. That makes the pictures for the recording and for reading the screen, and shows that the page reads each of them right.
// Usage: bun dev/film-kit.ts us picture     Costs about three cents of free credit. AGAIN=1 takes the last film, SHOTS=<folder> keeps every picture.
import { onward, stepOf, type Kit, type Step, type Way } from "../lessons/kit";
import { KITS } from "../lessons/shelf";
import { desktopReady, remove, restore, screenshot, sleep, type Machine } from "../spike/daytona";
import { act } from "../spike/lesson";
import { viewAddress } from "../spike/view";
import type { Pixels } from "../src/live/compare";
import { ARTS } from "../src/kit/art";
import { distances, nearest, type Pictures } from "../src/kit/read";
import { Darkroom } from "../src/photo/own/darkroom";
import { recording } from "./recording";
import { out, pixels, release, results, roll, sure, tests } from "./roll";
import { TRIES } from "./tries";
import { pack } from "./webp";

const id = process.argv[3] ?? "", kit: Kit = KITS.find((k) => k.id === id) ?? (() => { throw new Error(`say which lesson: ${KITS.map((k) => k.id).join(", ")}`); })();
/** Something for the helper inside this computer. A bad line gets two more tries, as on the page. */
async function inside(m: Machine, what: object, body?: Uint8Array<ArrayBuffer>) {
  for (let tries = 1; ; tries++) { const room = new Darkroom(await viewAddress(m)); try { return await room.job(what, body); } catch (e) { if (tries > 2) throw e; console.log(`once more: ${(e as Error).message}`); await sleep(1500); } finally { room.close(); } }
}
const film = await roll(`-${id}`, id, kit.stages, kit.untouched ? undefined : (m) => inside(m, { do: "keep" }));

/** `from`: the screen before it, if the list names this way. `was`: the last screen that the page knew. */
type Shot = { name: string; want?: string; from: string; was: string; png: Buffer; now: Pixels };
const sounds = new Map<string, Uint8Array>(); // what the program plays on a screen
const shots: Shot[] = [], away: Step[] = [["wait", 0.9], ["move", ...kit.rest], ["wait", 0.7]], HERE: Step = ["wait", 0];
async function visitor(play: (look: (name: string, want: string | undefined, from: string, ...steps: Step[]) => Promise<void>, m: Machine) => Promise<void>) {
  const m = await restore(film.snapshot, 400);
  let was = "start";
  try { await desktopReady(m); await play(async (name, want, from, ...steps) => { await act(m, ...steps, ...(steps.at(-1) === HERE ? [] : away)); const png = await screenshot(m); shots.push({ name, want, from, was, png, now: pixels(png) }); was = want ?? was; if (process.env.SHOTS) await Bun.write(`${process.env.SHOTS}/${id}-${shots.length}-${name}.png`, png); const h = want ? kit.scenes[want]?.hear : undefined; if (h?.live && h.file && !sounds.has(h.file)) sounds.set(h.file, (await inside(m, { do: "hear" })).body!); }, m); } finally { await remove(m); }
}
// Every way that the list names, in as few walks as possible.
const ways = Object.entries(kit.scenes).flatMap(([from, s]) => onward(s).map((way) => ({ from, way }))), left = new Set(ways), start = new Set(["start"]);
for (let size = 0; size !== start.size;) { size = start.size; for (const { from, way } of ways) if (start.has(from)) start.add(way.to); } // where the ways lead at all. Other screens only come up in dev/tries.ts
for (const e of ways) if (!start.has(e.from)) left.delete(e);
/** The shortest way from here to one that nobody has gone yet. */
function route(at: string): { from: string; way: Way }[] | undefined {
  const seen = new Set([at]); let paths: { from: string; way: Way }[][] = [[]], ends = [at];
  while (paths.length) {
    const next: typeof paths = [], nextEnds: string[] = [];
    for (const [i, path] of paths.entries()) for (const e of ways) if (e.from === ends[i]) { if (left.has(e)) return [...path, e]; if (!seen.has(e.way.to)) { seen.add(e.way.to); next.push([...path, e]); nextEnds.push(e.way.to); } }
    paths = next; ends = nextEnds;
  }
}
const walk = () => visitor(async (look) => { for (let at = "start", path; (path = route(at)); ) for (const e of path) { left.delete(e); const [kind, x, y] = e.way.do[0]; if (kind === "click") await look(`over ${e.way.to}`, e.from, "", ["move", x, y], ["wait", 0.7], HERE); await look(e.way.to, e.way.to, e.from, ...e.way.do); at = e.way.to; } }); // the pointer may lie on the target for long, and that often changes how it looks
const tried = TRIES[id] ?? {}, words = kit.own && (tried.own ?? kit.own.example);
await Promise.all([
  (async () => { while (left.size) { const before = left.size; await walk(); if (left.size === before) throw new Error("some ways can't be reached"); } })(),
  ...(tried.visitors ?? []).map((steps) => visitor(async (look) => { for (const { name, want, do: what } of steps) await look(name, want, "", ...what); })),
  visitor(async (look, m) => {
    const took = async (what: object, sound?: Uint8Array<ArrayBuffer>) => { const { took, body } = await inside(m, what, sound); console.log(`${JSON.stringify(what)}: ${took} s in the computer`); return body; };
    await look("lost", undefined, "", ...(tried.lost ?? [["key", "ctrl+n"], ["wait", 2]])); await took({ do: "again" }); await look("again", "start", "");
    await took({ do: "again", fresh: true }); await look("fresh", "start", "");
    if (words) { if (tried.first) await act(m, ...tried.first); await (kit.own!.kind === "voice" ? took({ do: "own" }, new Uint8Array(await recording())) : took({ do: "own", text: words })); await look("own", undefined, "", ...[]); }
    if (kit.keep) { const body = await took({ do: "save" }); const end = kit.keep.file.split(".").at(-1); await Bun.write(`${results}/own-${id}.${end}`, body!); sure(body!.length > 2000 && body!.length < 4_000_000, `a file of ${body!.length} bytes`); console.log(`look at spike/results/own-${id}.${end}`); }
  }),
]);
// What the page knows, and what it makes of each picture.
const known: Pictures = { start: film.last }; for (const s of shots) if (s.want && s.want !== "start" && !kit.scenes[s.want]?.free) known[s.want] ??= s.now;
const read = ARTS[id].read ?? nearest(kit.watch), wrong: string[] = [];
if (read(film.last, known, "start") !== "start") wrong.push("the film's last picture isn't read as the start");
for (const s of shots) {
  if (s.name === "own") continue;
  const is = read(s.now, known, s.was), far = distances(s.now, known, kit.watch).slice(0, 2).map((d) => `${d.name} ${(100 * d.far).toFixed(2)}%`).join(", "); console.log(`${s.from ? `${s.from} → ` : ""}${s.name}: read as ${is ?? "nothing"} (${far})`);
  if (is !== s.want) wrong.push(`${s.name} is read as ${is ?? "nothing"} and not as ${s.want ?? "nothing"}`);
}
sure(!wrong.length, wrong.join("; "));
const first = (name: string) => shots.find((s) => s.name === name)!, shown = Object.keys(kit.scenes).filter((n) => n !== "start" && shots.some((s) => s.want === n && s.from));
for (const name of Object.keys(kit.scenes)) if (name.length + id.length + 1 > 20) throw new Error(`${stepOf(id, name)} is too long for Convex, which keeps 20 letters of a step`);
await release(`-${id}`, kit.title, film, async () => { if (kit.sound) await Bun.$`ffmpeg -hide_banner -loglevel error -y -i ${`${import.meta.dir}/../machine/${id}/tape.wav`} -b:a 64k -map_metadata -1 ${`${out}/${id}-tape.mp3`}`; await Promise.all([...[...sounds].map(([n, data]) => Bun.write(`${out}/${id}-${n}.mp3`, data)), ...shown.map((n) => pack(first(n).png, `${out}/${id}-${n}.webp`)), ...["lost", "own"].filter(first).map((n) => pack(first(n).png, `${tests}/${id}-${n}.webp`))]); });
process.exit();
