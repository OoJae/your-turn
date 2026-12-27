// What the teacher says next in the lesson with the guest list. It has read the real list first (read.ts), so it only says what stands there.
import { GUESTS } from "../../lessons/guest-list";
import type { Snag } from "../live/desk";
import { YOU, type State } from "./read";

/** choose: the program asks its question. apart: only the names moved. arrow: undo that. together: well done. letter, sort: the visitor does it all alone, with their own name on the list. placed: they are where they belong. */
export type Step = "choose" | "apart" | "arrow" | "together" | "letter" | "sort" | "placed" | "gone";
/** `asking`: the question is open. `picked`: the names are blue, so the program knows what to sort. `you`: the visitor's own row is on the list. `nuts`: who has the allergy now. `place`: the visitor's row. `rested`: there was time to read, and the voice is done. */
export type Seen = { asking: boolean; state: State; picked: boolean; you: boolean; nuts?: string; place?: number; names?: (string | undefined)[]; rested: boolean };
/** `then`: what the teacher's own hand does next. "ask" brings the question back, and "write" asks for the visitor's name once more. */
export type Answer = { step: Step; say: string; then?: "ask" | "write" };

export const INSTEAD = (phone: boolean) => `${phone ? "Tap" : "Click"} one of the two buttons in this recording`;
export const MISSED = (phone: boolean) => `The recording only answers ${phone ? "taps" : "clicks"} on the two buttons.`, FILMED = "The real program did this when we filmed it.";
export const OPENING = "Your turn. “Extend selection” or “Current selection”? One of them ruins the party.";
export const WHOLE = "Every row stayed whole. “NUTS!” still stands beside Zoe.";
export const mixed = (nuts = "Hana") => `Only the names moved. ${nuts === YOU ? "Now the nut allergy is yours" : `Now ${nuts} has the nut allergy`}, and Zoe gets the walnut cake.`;
export const arrow = (phone: boolean) => `Quick, undo it. ${phone ? "Tap" : "Click"} the curved arrow in the ring.`;
export const CANCELLED = "You pressed Cancel, so nothing was sorted. I’ll ask again.", BACK = "Everything is back in its place. I’ll ask again.", OTHER = "The same question. Now press the other button.", ONCE_MORE = "I put it back, and ask again.", DARE = "Go on, press “Current selection”. Nothing can break here.";
export const FIRST = "The box wants an answer first. Press one of its buttons.", PUT_BACK = "The list looks different now. I’ll put it back in order.", TOO_FAR = "That was one undo too many. I’ll put it right.", GONE = "I can’t read this list any more. Start again for a fresh computer.";
export const NAME = "You’re coming too, of course. What’s your name?", WRITING = "I put the list back, and write you in at the bottom.", AGAIN = "Your row is gone now. Shall I write you in again?", FAILED = "That didn’t work. Try once more.";
export const letter = (phone: boolean) => `You’re in row 14. Now you sort them. ${phone ? "Tap" : "Click"} the letter A, above the names.`, once = (phone: boolean) => `Everything is back. Once more: ${phone ? "tap" : "click"} the letter A.`, cancelled = (phone: boolean) => `Nothing was sorted. ${phone ? "Tap" : "Click"} the letter A once more.`;
/** The same if the names are still blue, as they mostly are. */
export const onceBlue = (phone: boolean) => `Everything is back, and the names are still blue. So ${phone ? "tap" : "press"} Sort again.`, cancelledBlue = (phone: boolean) => `Nothing was sorted, and the names are still blue. So ${phone ? "tap" : "press"} Sort again.`;
export const sort = (phone: boolean) => `The names are blue. Now ${phone ? "tap" : "press"} Sort, the button with A above Z.`, LETTER_FIRST = "First the letter A, so that all the names turn blue.";
export const ASKED = "There’s the question again. You know which one.", ALONE = "Sorted without a question. Nothing was blue, so it took the whole list.", EXCEL = "Remember it for Excel. There the good button says “Expand the selection”.";
/** Where the visitor's own row ended up. */
export function placed(place = 0, names: (string | undefined)[] = []) {
  const above = names[place - 2], below = names[place];
  return place === 2 ? `There you are, right at the top, before ${below}.` : !below ? `There you are, at the very end, after ${above}.` : `There you are, between ${above} and ${below}.`;
}
/** Everything it may say about that, for the voice. */
export const PLACES = (() => { const all = [...GUESTS].sort(); return [placed(2, ["", "", all[0]]), ...all.slice(1).map((g, i) => placed(3, ["", all[i], "", g])), placed(3, ["", all.at(-1)])]; })();

/** The same step once more in other words, for whoever is stuck. */
export const tip = (at: Snag, phone: boolean) => (({
  choose: "“Extend” takes the whole rows along. “Current” moves only the names.",
  arrow: `It’s the first of the two curved arrows. One ${phone ? "tap" : "click"} is enough.`,
  letter: `The letter A, at the very top of the list. ${phone ? "Tap" : "Click"} inside the ring.`,
  sort: `The button in the ring. One ${phone ? "tap" : "click"} is enough.`,
}) as Record<string, string>)[at];
export const stuckAt = (step: Step): Snag | undefined => (step === "choose" || step === "arrow" || step === "letter" || step === "sort" ? step : undefined);

/** Given where the visitor is and what the list shows, the next step and the teacher's words. Nothing means: stay quiet. */
export function coach(step: Step, { asking, state, picked, you, nuts, place, names, rested }: Seen, phone = false): Answer | undefined {
  if (asking) return step === "letter" || step === "sort" ? { step: "choose", say: ASKED } : undefined;
  if (step === "together" || step === "placed" || step === "gone") return; // the lesson is done, and the visitor may try whatever they like
  if (state === "together") return you ? { step: "placed", say: step === "choose" || step === "apart" || step === "arrow" ? placed(place, names) : ALONE } : { step: "together", say: WHOLE };
  if (state === "apart") return step === "apart" ? (rested ? { step: "arrow", say: arrow(phone) } : undefined) : step === "arrow" ? undefined : { step: "apart", say: mixed(nuts) };
  if (state === "start") {
    if (step === "choose") return you ? (picked ? { step: "sort", say: cancelledBlue(phone) } : { step: "letter", say: cancelled(phone) }) : { step: "choose", say: CANCELLED, then: "ask" };
    if (step === "apart" || step === "arrow") return you ? (picked ? { step: "sort", say: onceBlue(phone) } : { step: "letter", say: once(phone) }) : { step: "choose", say: BACK, then: "ask" };
    if (step === "letter" && picked) return { step: "sort", say: sort(phone) };
    if (step === "sort" && !picked) return { step: "letter", say: LETTER_FIRST };
  }
}
