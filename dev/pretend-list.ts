// The pretend computer of the lesson with the guest list (see pretend.ts): what LibreOffice does with the lesson's clicks and keys, put together from pictures of the real one. Only for development and tests.
import { readFile } from "node:fs/promises";
import { APART, BOX, CANCEL, EDGE, FOOD, FREE, GUESTS, HEADING, LETTER, NAMES, rowAt, ROWS, SORT, TOGETHER, UNDO, type Spot } from "../lessons/guest-list";
import { filmed, unpack } from "./webp";

const W = 1280, load = async (name: string) => unpack(await readFile(`${import.meta.dirname}/pictures/list-${name}.webp`));
export const start = await filmed("guest-list"); // the question is open
const [plain, blue, asked] = await Promise.all(["typed", "blue", "asked"].map(load)); // the list with a fourteenth row, "Lara" and "eggs"
const REST = { x: FOOD.x - 74, w: FOOD.w + 74 }, KEYS: Record<number, string> = { 0xff0d: "enter", 0xff09: "tab", 0xff1b: "esc", 0xff50: "home" };

/** One row: whose name is in it, and the rest, by the row of the film where it stood. Row 14 is the visitor's own. */
type Sheet = { names: string[]; seats: number[]; food: string; heading: boolean; wide: boolean };
const first: Sheet = { names: [HEADING, ...GUESTS], seats: Array.from({ length: GUESTS.length + 1 }, (_, i) => i + 1), food: "", heading: true, wide: true };

/** A letter that nobody can read, but every letter looks different, and always the same. */
const letter = (c: string) => { let n = c.codePointAt(0)! * 2654435761 >>> 0; return Array.from({ length: 20 }, () => { n = (n * 1103515245 + 12345) >>> 0; return (n >> 16) & 1; }); };

export class ListComputer {
  private sheet = first; private past: Sheet[] = [{ ...first, heading: false, wide: false }, { ...first, heading: false }]; private future: Sheet[] = [];
  private blue = true; private asks = true; private box: Spot = [0, 0]; private cell: [row: number, column: number] = [1, 0]; private typed = ""; private down?: Spot; private ctrl = false; private last = 0;
  private shown?: { key: string; picture: Buffer };
  constructor(wrong = false) { if (wrong) { this.asks = false; this.sort(true); } }

  private change(sheet: Sheet) { this.past = [...this.past, this.sheet]; this.future = []; this.sheet = sheet; }
  /** `whole`: every row stays in one piece, and the heading stays where it is. */
  private sort(whole: boolean) {
    const { names, seats } = this.sheet, order = names.map((n, i) => ({ n, s: seats[i] })).filter(({ n }, i) => !(whole && i === 0) && n).sort((a, b) => a.n.localeCompare(b.n));
    if (whole) order.unshift({ n: names[0], s: seats[0] });
    this.change({ ...this.sheet, names: order.map(({ n }) => n), seats: whole ? order.map(({ s }) => s) : seats }); this.blue = true;
  }
  private step(from: Sheet[], to: Sheet[]) { const sheet = from.at(-1); if (!sheet) return; to.push(this.sheet); from.pop(); this.blue = sheet.names.length === this.sheet.names.length; this.sheet = sheet; }
  private write(then: "right" | "next") {
    const [row, column] = this.cell, names = [...this.sheet.names], seats = [...this.sheet.seats];
    if (this.typed) {
      if (row === FREE && column !== 0) { if (column === 2) this.change({ ...this.sheet, food: this.typed }); else this.change({ ...this.sheet }); }
      else if (column === 0 && row <= names.length + 1) { names[row - 1] = this.typed; if (row > seats.length) seats[row - 1] = FREE; this.change({ ...this.sheet, names, seats }); }
    }
    this.typed = ""; this.cell = then === "right" ? [row, column + 1] : [row + 1, 0]; this.blue = false;
  }
  key(sym: number, down: boolean) {
    if (sym === 0xffe3) this.ctrl = down;
    if (!down || sym >= 0xffe0 && sym <= 0xffef) return;
    const name = KEYS[sym], c = sym < 256 ? String.fromCharCode(sym) : sym >= 0x1000000 ? String.fromCodePoint(sym - 0x1000000) : "";
    if (this.asks) { if (name === "esc") this.asks = false; return; }
    if (this.ctrl) {
      if (c === "z") this.step(this.past, this.future); else if (c === "y") this.step(this.future, this.past); else if (c === "b" && this.cell[1] < 0) this.change({ ...this.sheet, heading: !this.sheet.heading });
      else if (name === "home") { this.cell = [1, 0]; this.blue = false; this.typed = ""; }
    } else if (name === "esc") this.typed = ""; else if (name === "enter" || name === "tab") this.write(name === "tab" ? "right" : "next"); else if (c) { this.typed += c; this.blue = false; }
  }
  mouse(x: number, y: number, pressed: boolean) {
    if (pressed) { this.down ??= [x, y]; return; }
    if (!this.down) return;
    const [a, b] = this.down, [dx, dy] = this.box, on = ([u, v]: Spot, w = 13, h = 13, by = this.asks ? this.box : [0, 0]) => Math.abs(a - u - by[0]) <= w && Math.abs(b - v - by[1]) <= h; this.down = undefined;
    if (this.asks) {
      if (Math.abs(x - a) + Math.abs(y - b) > 8) { if (a - dx > BOX.x && a - dx < BOX.x + BOX.w && b - dy > BOX.y && b - dy < BOX.y + 28) this.box = [dx + x - a, dy + y - b]; }
      else if (on(TOGETHER, 73, 16)) { this.asks = false; this.sort(true); } else if (on(APART, 73, 16)) { this.asks = false; this.sort(false); } else if (on(CANCEL, 73, 16)) this.asks = false;
      return;
    }
    const twice = Date.now() - this.last < 400; this.last = Date.now();
    if (on(UNDO)) this.step(this.past, this.future);
    else if (on(SORT)) { if (this.blue) { this.asks = true; this.box = [0, 0]; } else if (this.cell[0] <= this.sheet.names.length + 1) this.sort(true); }
    else if (twice && on(EDGE, 5, 9) && !this.sheet.wide) this.change({ ...this.sheet, wide: true });
    else if (on(LETTER, 75, 9)) { this.blue = true; this.cell = [1, 0]; }
    else if (b >= ROWS.y && b < rowAt(ROWS.n + 1)) { const row = Math.floor((b - ROWS.y) / ROWS.h) + 1; if (this.typed) this.write("right"); this.cell = [row, a < 37 ? -1 : a < 191 ? 0 : a < 265 ? 1 : 2]; this.blue = false; }
  }

  /** What the computer shows. */
  get picture(): Buffer {
    const { sheet, blue: marked, asks, box, typed, cell } = this, key = JSON.stringify([sheet, marked, asks, box, typed, cell[1] < 0]); if (this.shown?.key === key) return this.shown.picture;
    const picture = sheet === first && asks && !box[0] && !box[1] ? start : this.paint(); this.shown = { key, picture };
    return picture;
  }
  private paint() {
    const { sheet: { names, seats, food, heading, wide }, asks, box: [dx, dy] } = this, from = asks ? asked : this.blue ? blue : plain, out = Buffer.from(from), at = (x: number, y: number) => (y * W + x) * 4;
    const copy = (row: number, to: number, { x, w }: { x: number; w: number }) => { for (let v = 2; v < ROWS.h - 2; v++) from.copy(out, at(x, rowAt(to) + v), at(x, rowAt(row) + v), at(x + w, rowAt(row) + v)); };
    const empty = (row: number, { x, w }: { x: number; w: number }) => { const dot = Buffer.from(from.subarray(at(x + w - 6, rowAt(row) + 6), at(x + w - 5, rowAt(row) + 6))); for (let v = 2; v < ROWS.h - 1; v++) for (let u = 0; u < w - 2; u++) dot.copy(out, at(x + u, rowAt(row) + v)); };
    const text = (row: number, { x, w }: { x: number; w: number }, words: string) => {
      empty(row, { x, w });
      [...words].forEach((c, i) => letter(c).forEach((is, k) => { if (is) for (let v = 0; v < 3; v++) for (let u = 0; u < 2; u++) { const X = x + 5 + i * 9 + (k % 4) * 2 + u; if (X < x + w - 2) out.fill(0, at(X, rowAt(row) + 8 + Math.floor(k / 4) * 3 + v), at(X, rowAt(row) + 8 + Math.floor(k / 4) * 3 + v) + 3); } }));
    };
    const order = [HEADING, ...GUESTS];
    for (let row = 1; row <= FREE; row++) {
      const name = names[row - 1], seat = seats[row - 1], known = order.indexOf(name);
      if (!name) empty(row, NAMES); else if (known < 0) text(row, NAMES, name); else if ((name === HEADING && !heading) || (name === "Grandma Rose" && !wide)) text(row, NAMES, `${name}…`); else copy(known + 1, row, NAMES);
      if (!seat) empty(row, REST); else { copy(seat, row, REST); if (seat === FREE) { if (food) text(row, FOOD, food); else empty(row, FOOD); } }
    }
    if (this.typed) text(this.cell[0], this.cell[1] === 2 ? FOOD : NAMES, this.typed);
    if (asks && (dx || dy)) { // the box somewhere else
      const cut = (x: number) => Math.max(0, Math.min(W, x)); for (let v = BOX.y; v < BOX.y + BOX.h; v++) blue.copy(out, at(BOX.x, v), at(BOX.x, v), at(BOX.x + BOX.w, v));
      for (let v = BOX.y; v < BOX.y + BOX.h; v++) if (v + dy >= 0 && v + dy < 720) { const l = cut(BOX.x + dx), r = cut(BOX.x + BOX.w + dx); if (r > l) asked.copy(out, at(l, v + dy), at(l - dx, v), at(r - dx, v)); }
    }
    return out;
  }
}
