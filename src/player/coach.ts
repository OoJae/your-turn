// What the teacher says next. It looks at the real screen first, so it can't praise something that didn't happen.
import { UNDONE, type Colour, type Place } from "../../lessons/old-photo";

/** see: the photo just turned, and nobody talks over it. */
export type Step = "click" | "see" | "drag" | "ok" | "undo" | "old" | "end" | "lost";
export type Seen = {
  colour?: Colour; // the big sail's. None if something is in front of it.
  boxOpen: boolean; reset?: boolean; // the box is still open, but the teacher's settings in it are gone
  clicked: boolean; place?: Place; // the visitor just clicked, and where on the photo
  rested?: boolean; // the visitor had time to look at what the good click did
  dragged: boolean; moved: boolean; hidden?: boolean; // the visitor just moved the box, or has moved it before, and now OK is outside the picture
  undone: boolean; // the photo looks as it did before the teacher touched it
  cancelled?: boolean; // the box closed without OK after all. On a busy computer the photo loses its colours only a while later.
};
export const onItsWay = (phone: boolean) => `Your ${phone ? "tap" : "click"} is on its way. The connection is slow.`;
export const opening = (phone: boolean) => `Your turn. ${phone ? "Tap" : "Click"} the big sail. Yes, in the video.`;
const GONE = "The box closed, and your colours went with it. Start again for a fresh computer.";
export const MISSED = "Just missed. OK is at the bottom right of the box.", HIDDEN = "OK is out of sight now. Drag the box back until you see it.";
export const COVERED = "The box is in front of the big sail. Drag it away by its top bar.";
export const DONE = "You did that. Fifty years of pink, gone.", REST = 3000; // ms that the photo gets, with only these words

/** Where somebody can be stuck. "own": at the click in a photo of their own. */
export type Snag = "click" | "drag" | "ok" | "undo" | "own";
/** The same step once more in other words, for whoever is stuck. */
export const tip = (at: Snag, phone: boolean) => ({
  click: `It’s the tall pale shape on the left. ${phone ? "Tap" : "Click"} inside the ring.`,
  drag: phone ? "Put a finger on the bar in the ring, and pull it aside." : "Hold the mouse button down on the bar in the ring, and move.",
  ok: `OK is the button in the ring. One ${phone ? "tap" : "click"} is enough.`,
  undo: "Press the button below, and don’t let go for a few seconds.",
  own: `Look for a white shirt, a grey wall or a cloud, and ${phone ? "tap" : "click"} on it.`,
})[at];
/** Where somebody is stuck, if there is a tip for it. */
export const stuckAt = (step: Step): Snag | undefined => (step === "click" || step === "drag" || step === "ok" || step === "undo" ? step : undefined);

const CLUE: Record<Place, string> = {
  sail: "That sail was the clue.", sky: "The sky was the clue. It should be grey too.", hull: "The white hull was the clue.", sea: "The white foam was the clue.", boat: "That spot was the clue.",
};
const WARM: Partial<Record<Place, string>> = { sail: "Nearly. That bit of sail isn’t clean white.", sea: "The sea isn’t grey, it’s blue.", hull: "That side lies in blue shade." };

/** The answer to a click in the recording, or to a wrong one: what it did to the photo, and why. No place means that the visitor clicked a button instead. */
export function reply(colour: Colour, place?: Place) {
  if (colour === "pink") return "Nothing changed yet. Try the big sail on the left.";
  if (!place) return colour === "white" ? "That took the pink away too." : "That changed the colours too. Now try the big sail.";
  if (colour === "white") return CLUE[place];
  if (colour === "green") return "You picked something red, so the photo went green. Try the big sail.";
  return `${WARM[place] ?? "That spot was never white or grey."} So the photo came out too warm. Try ${place === "sail" ? "an empty part of the big one" : "the big sail"}.`;
}

/** Given where the visitor is and what the screen shows, the next step and the teacher's words. Nothing means: stay quiet. */
export function coach(step: Step, now: Seen, phone = false): { step: Step; say: string } | undefined {
  const { colour, place, clicked, dragged } = now, press = phone ? "tap" : "click", keep = `${phone ? "Now tap" : "Now press"} OK in the box to keep your colours.`;
  if (step === "click" || step === "see" || step === "drag" || step === "ok") {
    if (now.reset) return { step: "lost", say: "That took my settings back too. Start again for a fresh computer." };
    if (!now.boxOpen) return colour === "pink"
      ? { step: "lost", say: GONE }
      : { step: "undo", say: "Kept. Now hold the button below, and watch everything we did go backwards." };
    if ((clicked || dragged) && !colour && step === "click") return { step, say: COVERED };
    if (clicked && colour && (step === "click" || (colour !== "white" && colour !== "pink")))
      return colour === "white" ? { step: "see", say: place ? DONE : reply(colour) } : { step: "click", say: reply(colour, place) };
    if (clicked && colour === "pink") return { step: "click", say: `The pink is back. ${phone ? "Tap" : "Click"} the big sail again.` };
    if (dragged && step === "click" && colour !== "white") return { step, say: `It moves, because it’s a real window. Now ${press} the big sail.` };
    if ((dragged || (step === "see" && now.rested)) && now.hidden) return { step: "drag", say: HIDDEN };
    if (dragged && step !== "ok") return { step: "ok", say: step === "click" ? `The pink is gone. ${keep}` : `It’s a real window on a real computer. ${phone ? "Tap" : "Press"} OK in it to keep your colours.` };
    if (step === "see" && now.rested) return phone || now.moved ? { step: "ok", say: keep } : { step: "drag", say: "Now drag the box by its top bar. No video lets you do that." };
  }
  if (step === "undo" && now.cancelled) return { step: "lost", say: GONE };
  if (step === "undo" && now.undone) return { step: "old", say: UNDONE.at(-1)! };
  // Only once the colours are really back on the screen.
  if (step === "old" && !now.undone && colour && colour !== "pink") return { step: "end", say: colour === "white" ? "One click, and all that pink is gone." : "There it is again, your own version." };
}
