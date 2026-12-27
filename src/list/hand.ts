// The teacher's hand at work on the visitor's computer. The page moves the real mouse and types on the real keyboard, looks at the screen after each step, and goes on only once the program has answered.
import { BOX, CANCEL, EDGE, FIRST, FOOD, FREE, LETTER, NEAR, rowAt, ROWS, SORT, UNDO, type Spot } from "../../lessons/guest-list";
import { difference, part, type Pixels } from "../live/compare";
import type { Live } from "../live/live";
import { asking, judge, learnYou, read, type Known, type State } from "./read";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const STEP = 33, GLIDE = 15; // ms from one place to the next, and places on the way
const ANSWER = 8000, MOST = 12; // ms that a busy computer may need for an answer, and how many of the visitor's own changes are undone
/** What the hand needs from the page. `live` is empty once the computer or the line is gone, and then it stops. `speaks`: whether the teacher's voice is in the middle of a sentence. */
export type Around = { live(): Live | undefined; film: Pixels; show(x: number, y: number, down: boolean): void; speaks(): boolean };
class Gone extends Error {}

/** The buttons of the question, as they look where the program puts it. False if the visitor has moved it, or if another box is open. */
export const atHome = (screen: Pixels, film: Pixels) => { const box = { ...NEAR, w: BOX.w, h: 44 }; return difference(part(screen, box), part(film, box), undefined, 60) < 0.12; };
/** Whether the whole first column is blue. A row in the middle of the list tells. */
export const picked = ({ data, width }: Pixels) => [8, 11].every((row) => { const i = ((rowAt(row) + 4) * width + 180) * 4; return data[i + 2] - data[i] > 20; });

export class TeachersHand {
  private at: Spot = [640, 640]; private stopped = false;
  constructor(private around: Around, private known: Known, private you: boolean) {}
  stop() { this.stopped = true; }
  private get live() { const l = this.around.live(); if (this.stopped || !l?.up) throw new Gone(); return l; }
  private look() { const p = this.live.pixels(); if (!p) throw new Gone(); return p; }
  private state(): State { return judge(read(this.look(), this.known), this.you); }
  /** Waits until the screen shows it. False if it never does. */
  private async until(is: () => boolean, ms = ANSWER) { for (const end = performance.now() + ms; performance.now() < end; await wait(100)) if (is()) return true; return is(); }
  /** Waits until the screen shows all that the program made of what we did just now. */
  private settled() { const now = performance.now(); return this.until(() => this.live.settled(now)); }
  private async click(to: Spot) {
    const [x, y] = this.at;
    for (let i = 1; i <= GLIDE; i++) { const k = (i / GLIDE) ** 2 * (3 - (2 * i) / GLIDE), spot: Spot = [Math.round(x + (to[0] - x) * k), Math.round(y + (to[1] - y) * k)]; this.live.mouse(spot, false); this.around.show(...spot, false); await wait(STEP); }
    this.at = to;
    for (const down of [true, false]) { this.live.mouse(to, down); this.around.show(...to, down); await wait(110); }
    this.live.knock();
  }
  /** The hand is often quicker than the voice. This lets the teacher finish the sentence. */
  heard() { return this.until(() => !!this.live && !this.around.speaks()); }
  /** Out of the way, so that nobody has a hand in front of the buttons. */
  private async rest() { this.at = [640, 640]; this.live.mouse(this.at, false); this.live.knock(); await wait(200); }

  /** Presses it until the list is in its first order again. False if that never comes, or once nothing changes any more. */
  private async walk(press: () => Promise<void> | void) {
    const rows = { x: 0, y: ROWS.y, w: FOOD.x + FOOD.w, h: ROWS.h * ROWS.n }; let same = 0;
    for (let i = 0; i < MOST && same < 2 && this.state() !== "start"; i++) {
      const before = part(this.look(), rows); await press(); this.live.knock(); await this.until(() => this.state() === "start", 1500); await this.settled(); // one of their changes may be out of sight
      same = difference(before, part(this.look(), rows)) < 0.0005 ? same + 1 : 0;
    }
    return this.state() === "start";
  }
  /** Back to the order in which the list began. False if it can't be found again. */
  private async mend() {
    if (asking(this.look())) { this.live.key("esc"); this.live.knock(); await wait(400); if (asking(this.look()) && atHome(this.look(), this.around.film)) await this.click(CANCEL); await this.settled(); if (asking(this.look())) return false; } // no question may be open
    if (this.state() === "start") return true;
    this.live.key("esc"); this.live.key("home", true); this.live.knock(); await this.settled(); // they may only have scrolled away, opened a menu, or begun to type
    if (await this.walk(() => this.click(UNDO))) return true;
    if (await this.walk(() => this.live.control("y"))) return true; // they had undone more than their own change
    if (this.you) return false;
    await this.walk(() => this.click(UNDO)); // everything is undone, and nothing brings it back. So the teacher does it all once more
    await this.click(EDGE); for (const down of [true, false]) { this.live.mouse(EDGE, down); await wait(60); } await wait(600);
    await this.click([17, 209]); await wait(300); this.live.control("b"); this.live.knock(); await this.settled();
    return this.state() === "start";
  }
  /** Brings the question back onto the screen, with the list in its first order. */
  async ask() {
    if (!(await this.mend())) return false;
    for (let tries = 0; tries < 2; tries++) {
      await this.click(LETTER); if (!(await this.until(() => picked(this.look())))) continue;
      await this.click(SORT); if (await this.until(() => asking(this.look()) && atHome(this.look(), this.around.film))) { await this.rest(); return true; }
      if (!(await this.mend())) return false;
    }
    return false;
  }
  /** Only puts the list back in its first order. */
  async back() { const ok = await this.mend(); await this.rest(); return ok; }
  /** Writes the visitor into the first free row, and learns what their name looks like there. */
  async write(name: string, food: string): Promise<Known | undefined> {
    if (!(await this.mend())) return;
    await this.click([FIRST[0], rowAt(FREE) + 15]); await this.settled();
    const odd = [...`${name}${food}`.normalize("NFC")].filter((c) => c.codePointAt(0)! > 126).join("");
    if (odd) { this.live.type(odd); this.live.key("esc"); this.live.knock(); await this.settled(); } // so that the computer's keyboard knows these letters
    this.live.type(name); this.live.key("tab"); this.live.type("1"); this.live.key("tab"); if (food) this.live.type(food); this.live.key("enter"); this.live.knock();
    await this.settled();
    const known = learnYou(this.known, this.look()); await this.rest();
    return known && judge(read(this.look(), known), true) === "start" ? known : undefined;
  }
}
/** Runs what the hand does. Undefined if it was stopped, or if the line broke. */
export const run = <T>(work: Promise<T>) => work.catch((e: Error) => { if (!(e instanceof Gone)) throw e; return undefined; });
