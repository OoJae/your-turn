// The pretend computer of every lesson that is a list of screens (see pretend.ts). It goes from one of the filmed screens to the next, by the same list as the page. Only for development and tests.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { inside, onward, wayAt, type Kit, type Spot, type Way } from "../lessons/kit";
import { KITS } from "../lessons/shelf";
import { filmed, unpack } from "./webp";

const HERE = `${import.meta.dirname}/..`, shots = new Map<string, Record<string, Buffer>>();
for (const k of KITS) {
  if (!existsSync(`${HERE}/public/film/${k.id}.bin`)) continue; // not filmed yet
  const all: Record<string, Buffer> = { start: await filmed(k.id) }, load = async (name: string, folder: string) => { const file = `${HERE}/${folder}/${k.id}-${name}.webp`; if (existsSync(file)) all[name] = await unpack(await readFile(file)); };
  await Promise.all([...Object.keys(k.scenes).filter((s) => s !== "start").map((s) => load(s, "public/film")), load("lost", "dev/pictures"), load("own", "dev/pictures")]); shots.set(k.id, all);
}
export const startOf = (id: string) => shots.get(id)?.start;
/** What it plays: as the filming heard it. */
export const soundOf = (c: KitComputer) => { const file = c.kit.scenes[c.scene]?.hear?.file; return file ? Bun.file(`${HERE}/public/film/${c.kit.id}-${file}.mp3`).bytes() : fileOf(c.kit); };
/** What its program saves: a real one's file, if the filming left one here, or a few bytes. */
export const fileOf = (kit: Kit) => { const at = Bun.file(`${HERE}/spike/results/own-${kit.id}.${kit.keep!.file.split(".").at(-1)}`); return at.exists().then((is) => (is ? at.bytes() : new TextEncoder().encode("%PDF-1.7 pretend"))); };

export class KitComputer {
  private at: string; private down?: Spot; readonly kit: Kit;
  constructor(id: string, wrong = false) { this.kit = KITS.find((k) => k.id === id)!; this.at = wrong ? this.kit.scenes.start.ways![0].to : "start"; }
  /** Any key gets a visitor lost, as in the filming. */
  key(_: number, down: boolean) { if (down && this.at !== "own" && Date.now() > this.deaf) this.at = "lost"; }
  /** Until when keys mean nothing: the teacher's own hand uses them. */
  private deaf = 0;
  mouse(x: number, y: number, pressed: boolean) {
    if (pressed) { this.down ??= [x, y]; return; }
    if (!this.down) return;
    const from = this.down, far = Math.hypot(x - from[0], y - from[1]), pulls = (w: Way) => w.do.some(([what]) => what === "drag"), k = (Math.round(from[1]) * 1280 + Math.round(from[0])) * 4, way = wayAt(onward(this.kit.scenes[this.at] ?? { say: [] }).filter((w) => (pulls(w) ? far > 12 : far < 12)), from, () => this.picture.subarray(k, k + 3)); this.down = undefined;
    const { sound } = this.kit; if (sound && far < 12 && inside(from, sound.play)) { this.since = Date.now(); return; } if (sound) this.since = undefined; // whatever else somebody does, it stops playing
    if (way) { const { then } = this.kit.scenes[this.at]; if (then) this.deaf = Date.now() + 1500 + then.do.reduce((ms, [what, n]) => ms + (what === "wait" ? Number(n) * 1000 : 250), 0); this.at = way.to; }
  }
  again() { this.at = "start"; this.since = undefined; }
  own() { this.at = "own"; this.since = undefined; }
  get scene() { return this.at; }
  /** Since when it plays, and whether it still does. */
  private since?: number;
  get playing() { if (this.since !== undefined && Date.now() - this.since > this.kit.sound!.seconds * 1000) this.since = undefined; return this.since !== undefined; }
  get picture(): Buffer { const all = shots.get(this.kit.id)!; const shot = all[this.at] ?? all.start; if (!this.playing) return shot;
    const out = Buffer.from(shot), { x, y, w, h } = this.kit.watch[0], at = Math.round(x + (w * (Date.now() - this.since!)) / 1000 / this.kit.sound!.seconds), dot = (a: number, b: number, colour: number[]) => out.set(colour, (b * 1280 + a) * 4); // a line over the wave, and a green mark at its upper end
    for (let b = y - 40; b < y + h; b++) dot(at, b, [20, 21, 26, 255]); for (let a = -4; a <= 4; a++) for (let b = 118; b < 124; b++) dot(at + a, b, [117, 213, 112, 255]); return out; }
}
