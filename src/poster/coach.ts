// What the teacher says next in the lesson with the sail. It has read the real pile of layers first (read.ts), so it only says what lies there.
import type { Snag } from "../live/desk";
import { READABLE, type Pile } from "./read";

/** lower: the visitor's click on the arrow. behind: a moment to look at it. pull: out from behind the sail. there: well done. dare: the same arrow once more. raise: up again from the bottom of the pile. stacked: they have seen all of it. yours: the same with a word of their own. */
export type Step = "lower" | "behind" | "pull" | "there" | "dare" | "raise" | "stacked" | "yours" | "gone";
/** `dragged`: they have just pulled at something. `own`: their own word is on the poster. `rested`: there was time to read, and the voice is done. */
export type Seen = Omit<Pile, "held"> & { dragged: boolean; own: boolean; rested: boolean };
export type Answer = { step: Step; say: string };

const tap = (phone: boolean) => (phone ? "Tap" : "Click"), press = (phone: boolean) => (phone ? "tap" : "click");
export const INSTEAD = (phone: boolean) => `${tap(phone)} the arrow that points down in this recording`;
export const MISSED = (phone: boolean) => `The recording only answers ${press(phone)}s on the arrows and on the photo.`;
export const OPENING = (phone: boolean) => `Your turn. ${tap(phone)} the arrow that points down, under the list. Once.`;
export const FRONT = "It moves, but it’s still in front of the sail. First the arrow in the ring.";
export const BEHIND = "And there it is, behind the sail. That was one click.";
export const PULL = "Now pull it out until everyone can read the year. Drag anywhere on the photo, to the right.";
export const FURTHER = "A bit further to the right. The sail still hides too much of it.", TOO_FAR = "That was a bit too far, and it leaves the photo. Drag it back to the left.";
export const THERE = "There. The year stands behind the sail, and nobody had to paint anything.";
export const DARE = (phone: boolean) => `And what if you ${press(phone)} that arrow once more?`;
export const UNDER = (phone: boolean) => `Gone. It lies under the whole photo now. ${tap(phone)} the arrow that points up.`;
export const STACKED = "And back. Whatever is higher in the list covers what is lower. That’s the whole trick.";
export const AGAIN = "There it is again. Now drag it to the right, until everyone can read the year.";
export const TOO_HIGH = (phone: boolean) => `One too many. Now it’s in front of the sail again. ${tap(phone)} the arrow that points down, once.`;
export const PUT_BACK = "Something else moved. I’ll stack the pile again.", WRONG = "That wasn’t the year, that was another layer. I’ll stack the pile again.";
export const REDO = (phone: boolean) => `The pile is as it was. ${tap(phone)} the arrow that points down, once.`;
export const GONE = "I can’t find the pile any more. Start again for a fresh computer.";

export const WORD = "Now a word of your own. A name, a place, whatever you like.", WRITING = "I’ll write it for you, letter by letter.", FAILED = "That didn’t work. Try once more.";
export const YOURS = "There it is, half behind the sail. Pull it wherever you like.", SAVING = "GIMP is saving your poster.", LATE = "The time is nearly up, so GIMP saves your poster now.", SAVED = "That’s your poster, just as GIMP made it. Keep it.";

export const FILMED = "The real program did this when we filmed it.";
export const RECORDED = (phone: boolean) => `And there it is, behind the sail. ${FILMED} ${tap(phone)} the photo, and it comes out.`, OUT = "Now everyone can read it.";

/** The same step once more in other words, for whoever is stuck. */
export const tip = (at: Snag, phone: boolean) => (({
  lower: `The small arrow in the ring, under the list. One ${press(phone)} is enough.`,
  pull: "Press on the photo and hold. Move to the right, and let go.",
  raise: `The other small arrow, the left one. One ${press(phone)} brings the year back.`,
}) as Record<string, string>)[at];
export const stuckAt = (step: Step): Snag | undefined => (step === "lower" || step === "pull" || step === "raise" ? step : undefined);

/** Given where the visitor is and what the pile looks like, the next step and the teacher's words. Nothing means: stay quiet. */
export function coach(step: Step, { state, share, edge, still, dragged, own, rested }: Seen, phone = false): Answer | undefined {
  if (state === "unclear" || !still || step === "gone") return;
  if (state === "front") return step === "lower" ? (dragged ? { step, say: FRONT } : undefined) : { step: "lower", say: TOO_HIGH(phone) };
  if (state === "under") return step === "raise" ? undefined : { step: "raise", say: UNDER(phone) };
  if (own) return step === "yours" ? undefined : { step: "yours", say: STACKED }; // where their own word stands is up to them
  const readable = share >= READABLE;
  if (step === "lower") return { step: "behind", say: BEHIND };
  if (step === "behind") return rested || dragged ? (readable ? { step: "there", say: THERE } : { step: "pull", say: PULL }) : undefined;
  if (step === "raise") return readable ? { step: "stacked", say: STACKED } : { step: "pull", say: AGAIN };
  if (step === "pull") return readable ? { step: "there", say: THERE } : dragged ? { step, say: edge ? TOO_FAR : FURTHER } : undefined;
  if (step === "there" && rested) return { step: "dare", say: DARE(phone) };
}

export const LONG = 12; // letters, so that they stay large enough to look good
/** One line of letters, numbers and simple signs. */
export const clean = (text: string) => [...text.normalize("NFC").replace(/[^\p{L}\p{M}\p{N} .,!?&’'-]/gu, "").replace(/^\s+/, "")].slice(0, LONG).join("");
