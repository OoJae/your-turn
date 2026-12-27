// Finds out which of a lesson's screens the real program shows. It compares what matters of the live screen with the pictures from the filming. No program in the computer tells the page anything.
import type { Kit } from "../../lessons/kit";
import { difference, part, type Pixels } from "../live/compare";

export type Pictures = Record<string, Pixels>;
/** `last`: where the visitor was. Nothing, if this is no screen of the lesson. */
export type Reader = (now: Pixels, known: Pictures, last: string) => string | undefined;
const MOST = 0.02, CLEAR = 0.004; // how many of the dots may differ from the picture, and by how much the next best one must be worse

/** How far this screen is from each picture, the nearest first. */
export function distances(now: Pixels, known: Pictures, watch: Kit["watch"]) {
  const size = watch.reduce((n, b) => n + b.w * b.h, 0), parts = watch.map((b) => part(now, b));
  return Object.entries(known).map(([name, p]) => ({ name, far: watch.reduce((n, b, i) => n + difference(parts[i], part(p, b), undefined, 60) * b.w * b.h, 0) / size })).sort((a, b) => a.far - b.far);
}
export const nearest = (watch: Kit["watch"], most = MOST, clear = CLEAR): Reader => (now, known) => { const [best, next] = distances(now, known, watch); return best && best.far < most && (!next || next.far - best.far > clear) ? best.name : undefined; };
