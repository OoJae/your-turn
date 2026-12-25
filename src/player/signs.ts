// Small pieces of the real program's screen, recorded while filming. With them the page recognises what the visitor's computer shows,
// instead of guessing it from what was pressed.
import { CANVAS, HAIR, TOOL, UNDONE } from "../../lessons/old-photo";
import { alike, difference, part, sample, type Pixels } from "../live/compare";

/** `closed`: the tool's name once the Levels box is gone. `steps`: a coarse photo after each undo but the last, which only brings back the `hair`. */
export type Signs = { closed: Pixels; hair: Pixels; steps: Pixels[] };

/** How far a dot may be off, in 255 steps. A slow line gets lighter pictures, and they blur small text: a tenth of its dots are off by more than 24, a hundredth by more than this. */
const OFF = 40;

/** From whole pictures of the screen: after OK, and after each undo. */
export const signsFrom = (ok: Pixels, undos: Pixels[]): Signs => ({ closed: part(ok, TOOL), hair: part(undos.at(-1)!, HAIR), steps: undos.slice(0, -1).map((p) => sample(p, CANVAS)) });

export const boxOpen = (screen: Pixels, { closed }: Signs) => difference(part(screen, TOOL), closed, undefined, OFF) > 0.2;

/** How many of the teacher's steps are undone, going by the photo. 0: none of them, or GIMP is still drawing. */
export function undoneSteps(screen: Pixels, { steps, hair }: Signs) {
  const n = 1 + steps.findIndex((s) => [0, -1, 1].some((up) => difference(sample(screen, CANVAS, up), s, undefined, OFF) < 0.02)); // GIMP may put the photo one dot higher or lower
  return n === steps.length && alike(screen, hair, HAIR) ? UNDONE.length : n;
}
