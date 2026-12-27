// The pretend computer of the lesson with the sail (see pretend.ts): GIMP's pile of three layers, its two arrows and its Move tool, put together from pictures of the real one. Only for development and tests.
import { readFile } from "node:fs/promises";
import { DOWN, PHOTO, ROWS, UP, YEAR, type Spot } from "../lessons/poster";
import { filmed, unpack } from "./webp";

const W = 1280, at = (x: number, y: number) => (y * W + x) * 4, LAYERS = ["word", "sail", "photo"] as const; type Layer = (typeof LAYERS)[number];
export const start = await filmed("sail-poster"), poster = `${import.meta.dirname}/../public/film/poster.jpg`; // the word is in front. And what the pretend GIMP saves, whatever is on it
const shot = async (name: string) => unpack(await readFile(`${import.meta.dirname}/../public/film/poster-${name}.webp`));
const clear = await shot("under"), middle = await shot("pulled"); // the photo without a word on it, and both arrows bright: GIMP greys the one that can't do anything
const MAST: Spot[] = [[141, 141], [343, 141], [465, 391], [349, 512]], LIST = { x: 768, w: 508 }, BOX = { x: 215, y: 141, w: 354, h: 172 }; // the sail's corners, the list, and where the year stood when the teacher wrote it
/** Whether a place is on the sail: on the same side of each of its edges. */
const onSail = (x: number, y: number) => MAST.every(([a, b], i) => { const [c, d] = MAST[(i + 1) % 4]; return (c - a) * (y - b) - (d - b) * (x - a) >= 0; });
const inside = (x: number, y: number) => x >= PHOTO.x && y >= PHOTO.y && x < PHOTO.x + PHOTO.w && y < PHOTO.y + PHOTO.h;
type Dots = [x: number, y: number, r: number, g: number, b: number][];
const YEARS: Dots = []; for (let y = BOX.y; y < BOX.y + BOX.h; y++) for (let x = BOX.x; x < BOX.x + BOX.w; x++) { const i = at(x, y); if (start[i] - clear[i] - start[i + 2] + clear[i + 2] > 60) YEARS.push([x, y, start[i], start[i + 1], start[i + 2]]); }
/** A word that nobody can read, but its letters are orange, and each looks different. It begins behind the sail, as the real one does. */
const letters = (word: string): Dots => { const wide = Math.min(70, Math.floor(330 / word.length)); return [...word].flatMap((c, i) => { let n = c.codePointAt(0)! * 2654435761 >>> 0; const out: Dots = []; for (let k = 0; k < 20; k++) { n = (n * 1103515245 + 12345) >>> 0; if (k % 4 === 3 || (!((n >> 16) & 3) && k % 4)) continue; for (let v = 0; v < 18; v++) for (let u = 0; u < wide / 4; u++) out.push([Math.round(370 + i * wide + ((k % 4) * wide) / 4 + u), 185 + Math.floor(k / 4) * 18 + v, 212, 80, 26]); } return out; }); };

export class PosterComputer {
  private order: Layer[] = [...LAYERS]; private held: Layer = "word"; private by: Record<Layer, Spot> = { word: [0, 0], sail: [0, 0], photo: [0, 0] }; private text = YEAR; private down?: Spot; private shown?: { key: string; picture: Buffer };
  constructor(wrong = false) { if (wrong) this.order = ["sail", "word", "photo"]; }
  key() {}
  /** The darkroom's jobs (machine/darkroom.py). */
  again() { this.order = [...LAYERS]; this.held = "word"; this.by = { word: [0, 0], sail: [0, 0], photo: [0, 0] }; this.text = YEAR; }
  word(text: string) { this.text = text; this.order = [...this.order.filter((l) => l !== "word")]; this.order.splice(1, 0, "word"); this.held = "word"; this.by = { ...this.by, word: [0, 0] }; }
  mouse(x: number, y: number, pressed: boolean) {
    if (pressed) { this.down ??= [x, y]; return; }
    if (!this.down) return;
    const [a, b] = this.down, on = ([u, v]: Spot) => Math.abs(a - u) <= 15 && Math.abs(b - v) <= 13, place = this.order.indexOf(this.held), swap = (to: number) => { if (to < 0 || to > 2) return; const o = [...this.order]; [o[place], o[to]] = [o[to], o[place]]; this.order = o; }; this.down = undefined;
    if (on(DOWN)) swap(place + 1); else if (on(UP)) swap(place - 1);
    else if (a > LIST.x && b >= ROWS.y && b < ROWS.y + 3 * ROWS.h) this.held = this.order[Math.floor((b - ROWS.y) / ROWS.h)];
    else if (inside(a, b)) { const [dx, dy] = this.by[this.held]; this.by = { ...this.by, [this.held]: [dx + x - a, dy + y - b] }; }
  }
  /** What the computer shows. */
  get picture(): Buffer {
    const key = JSON.stringify([this.order, this.held, this.by, this.text]); if (this.shown?.key === key) return this.shown.picture;
    const first = this.held === "word" && this.order.every((l, i) => l === LAYERS[i]) && this.text === YEAR && Object.values(this.by).every(([x, y]) => !x && !y), picture = first ? start : this.paint(); this.shown = { key, picture };
    return picture;
  }
  private paint() {
    const out = Buffer.from(clear), grey = (y: number, v: number) => { for (let x = 1120; x < 1240; x++) out.fill(v, at(x, y), at(x, y) + 3); };
    for (const [row, l] of this.order.entries()) for (let v = 0; v < ROWS.h - 1; v++) { const y = ROWS.y + row * ROWS.h + v, from = ROWS.y + LAYERS.indexOf(l) * ROWS.h + v; start.copy(out, at(LIST.x, y), at(LIST.x, from), at(LIST.x + LIST.w, from)); grey(y, l === this.held ? 55 : 36); }
    const arrows = [start, middle, clear][this.order.indexOf(this.held)]; for (let y = UP[1] - 13; y < UP[1] + 14; y++) arrows.copy(out, at(UP[0] - 28, y), at(UP[0] - 28, y), at(DOWN[0] + 28, y));
    const [px, py] = this.by.photo, [sx, sy] = this.by.sail, [wx, wy] = this.by.word, dot = (x: number, y: number, from: Buffer, i: number) => { if (inside(x, y)) from.copy(out, at(x, y), i, i + 3); };
    for (const l of [...this.order].reverse()) {
      if (l === "photo") { for (let y = PHOTO.y; y < PHOTO.y + PHOTO.h; y++) for (let x = PHOTO.x; x < PHOTO.x + PHOTO.w; x++) if (inside(x - px, y - py)) clear.copy(out, at(x, y), at(x - px, y - py), at(x - px, y - py) + 3); else out.fill(120, at(x, y), at(x, y) + 3); }
      else if (l === "sail") for (let y = 141; y < 512; y++) for (let x = 141; x < 465; x++) { if (onSail(x, y)) dot(x + sx, y + sy, clear, at(x, y)); }
      else for (const [x, y, r, g, b] of this.text === YEAR ? YEARS : letters(this.text)) if (inside(x + wx, y + wy)) out.set([r, g, b], at(x + wx, y + wy));
    }
    return out;
  }
}
