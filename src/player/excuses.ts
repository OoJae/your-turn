// What the page says about computers that it can't give, or that are gone.
import { contest, type House, type Why } from "../live/desk";

export const phone = matchMedia("(max-width: 640px), (pointer: coarse)").matches;
export const INSTEAD = `${phone ? "Tap" : "Click"} the big sail in this recording`;
export const LOST = "The connection was lost, so that computer is being wiped.", AWAY = "You left the page, so that computer has been wiped.";
/** Why a computer went away while its visitor was in it. */
export const GONE: Partial<Record<Why, string>> = { time: "Time’s up. That computer has been wiped.", again: "You asked for a computer in another tab, so this one has been wiped." };

const inMinutes = () => { const m = 60 - new Date().getUTCMinutes(); return m === 1 ? "in a minute" : `in ${m} minutes`; };
type Reason = [reason: string, back?: (() => string) | "never"]; // `back`: when to try again. Without it: in a moment.
/** Why there is no computer, or none any more for somebody who waited with the recording. */
const NONE: Partial<Record<Why, Reason>> = {
  gone: ["The free computers are all used up.", "never"],
  spent: ["Today’s free computers are all used up.", () => "tomorrow"],
  hour: ["This hour’s free computers are used up.", inMinutes],
  used: ["You’ve had your turns for today.", () => "tomorrow"],
  busy: ["Too many people came at once."],
  left: ["You lost your place in line."],
  time: ["Your computer’s time ran out."],
  again: ["You asked for a computer in another tab."],
  blind: ["Your browser hides pictures from web pages, so I can’t check a computer for you."],
};
/** `photo`: the visitor wanted it for a photo of their own. The recording is no use for that. */
export function sorry(why?: Why, photo = false) {
  const [reason, back] = (why && NONE[why]) ?? (["No computer would start this time."] as Reason), when = typeof back === "function" && back();
  if (photo) return back === "never" ? reason : `${reason} ${when ? `Come back ${when}.` : "Try again in a moment."}`;
  return `${reason} ${INSTEAD}${when ? `, or come back ${when}` : why === "again" ? " here" : " instead"}.`;
}

/** Against tracking, some browsers let a page read only noise from its own pictures (Tor Browser, for one). Then nothing here can tell what a screen shows. */
export const blind = (() => {
  const c = document.createElement("canvas"), pen = c.getContext("2d")!, want = [200, 100, 50, 255]; c.width = 8; c.height = 1;
  pen.fillStyle = "rgb(200 100 50)"; pen.fillRect(0, 0, 8, 1);
  return pen.getImageData(0, 0, 8, 1).data.some((v, i) => Math.abs(v - want[i % 4]) > 8);
})();

const n = (x: number) => x.toLocaleString("en");
/** How full it is. A single person inside is no news: that is the visitor. */
export function tally({ inside, left, computers }: House) {
  const turns = left.everyone + (contest ? left.contest : 0); // the kept ones are no use to anyone else
  return {
    turns, left: turns ? `${n(turns)} turns left today.` : "No turns left today.",
    people: inside > 1 ? `${n(inside)} people are inside right now.` : computers ? `${computers === 1 ? "One computer" : `${n(computers)} computers`} handed out so far.` : "Nobody has had a turn yet.",
  };
}
/** What another turn costs, for the button that takes it. `now`: the visitor still has this one, and "your last" would sound like a warning about it. */
export const price = (turns?: number, now = false) => (turns === 0 ? " (recording only)" : turns === 1 ? (now ? " (uses your last turn)" : " (your last turn today)") : "");
