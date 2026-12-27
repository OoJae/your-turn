// The pretend computer of every lesson that is a list of screens (see pretend.ts). It goes from one of the filmed screens to the next, by the same list as the page. Only for development and tests.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { onward, wayAt, type Kit, type Spot, type Way } from "../lessons/kit";
import { KITS } from "../lessons/shelf";
import { filmed, unpack } from "./webp";

const HERE = `${import.meta.dirname}/..`, shots = new Map<string, Record<string, Buffer>>();
for (const k of KITS) {
  if (!existsSync(`${HERE}/public/film/${k.id}.bin`)) continue; // not filmed yet
  const all: Record<string, Buffer> = { start: await filmed(k.id) }, load = async (name: string, folder: string) => { const file = `${HERE}/${folder}/${k.id}-${name}.webp`; if (existsSync(file)) all[name] = await unpack(await readFile(file)); };
  await Promise.all([...Object.keys(k.scenes).filter((s) => s !== "start").map((s) => load(s, "public/film")), load("lost", "dev/pictures"), load("own", "dev/pictures")]); shots.set(k.id, all);
}
export const startOf = (id: string) => shots.get(id)?.start;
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
    if (way) { if (this.kit.scenes[this.at].then) this.deaf = Date.now() + 1500; this.at = way.to; }
  }
  again() { this.at = "start"; }
  own() { this.at = "own"; }
  get picture(): Buffer { const all = shots.get(this.kit.id)!; return all[this.at] ?? all.start; }
}
