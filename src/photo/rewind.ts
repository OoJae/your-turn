// The button that takes everything back. While it is held, the real program undoes one step after the other. Let go, and it does them all again.
import { CANVAS, UNDONE } from "../../lessons/old-photo";
import { difference, part, type Pixels } from "../live/compare";
import { undoneSteps, type Signs } from "./signs";

const BACK = 1100, FORTH = 250; // ms from one undo to the next, and from one redo to the next
const MOST = 16; // undos in one go, in case the visitor changed more than we know of
const BRIEF = 500; // ms. Whoever lets go sooner has only tapped it.
const STILL = 0.00005; // a smaller share of the dots than this is no change. The hair is only 88 dots.

export const RETURNING = "Bringing it all back…", HOLD = "Keep it pressed, and don’t let go yet.", YOURS = "That one was yours.";
export class Rewind {
  /** What the teacher says while things go back. Empty once everything is on its way to where the visitor left it. */
  say = "";
  /** The photo looks as it did before the teacher touched it. */
  undone = false;
  private held = false; private since = -Infinity; private tapped = -Infinity; private steps = 0; private at = -Infinity; private from = 0; private changed = -Infinity; private last?: Pixels; private pinkSince?: number;
  /** `settled`: whether the screen shows all that GIMP made of a key pressed at that moment. It draws the photo in pieces, with pauses between them, so a quiet moment proves nothing. `busy`: whether the teacher is still speaking. */
  constructor(private press: (key: "z" | "y") => void, private signs: Signs, private settled: (moment: number) => boolean, private busy = () => false) {}
  /** Nothing of this is going on, and the photo shows it, so whatever it does now is somebody else's doing. */
  get idle() { return !this.held && !this.steps && this.settled(this.at); }
  hold(on: boolean, now = performance.now()) { if (on) this.since = now; else if (this.held && now - this.since < BRIEF) this.tapped = now; this.held = on; }

  /** Call this for every look at the screen. It speaks only about what the photo already shows, so a slow line can't make it wrong. */
  look(screen: Pixels, pink: boolean, now = performance.now()) {
    const photo = part(screen, CANVAS), shows = undoneSteps(screen, this.signs), since = now - this.at, said = this.say;
    if (!this.last || difference(photo, this.last) > STILL) this.changed = now;
    this.last = photo;
    const answered = this.changed > this.at, done = this.settled(this.at);
    this.undone = shows === UNDONE.length || (this.undone && !answered);
    if (!this.held) {
      if (this.steps && since > FORTH) this.go("y", shows, now);
      // All of it is on its way once the last key is sent, but on a slow line the photo shows that only seconds later.
      this.say = this.steps || (pink && !done) ? RETURNING : now - this.tapped < 3000 ? HOLD : "";
      return;
    }
    if (shows) this.say = UNDONE[shows - 1];
    else if (this.steps && done && answered) { // the visitor's own work, or a photo that they zoomed or moved, so we can only count
      this.pinkSince = pink ? (this.pinkSince ?? this.steps) : undefined;
      this.say = this.pinkSince === undefined ? YOURS : UNDONE[Math.min(this.steps - this.pinkSince, UNDONE.length - 2)];
    } else if (this.steps && done && pink) { this.undone = true; this.say = UNDONE.at(-1)!; } // nothing left to undo
    // A new sentence first: the voice begins it only after this look, so `busy` can't know of it yet.
    if (!this.undone && this.steps < MOST && since > BACK && this.say === said && !this.busy() && (!this.steps || (shows && shows !== this.from) || done)) this.go("z", shows, now);
  }
  private go(key: "z" | "y", shows: number, now: number) {
    this.press(key); this.steps += key === "z" ? 1 : -1; this.at = now; this.from = shows;
    if (key === "y") this.undone = false;
  }
}
