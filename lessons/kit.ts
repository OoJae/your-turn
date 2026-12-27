// What a lesson of the shelf is made of. The first three lessons are written by hand (old-photo.ts, guest-list.ts, poster.ts). All others are a list of screens, as here,
// and the page (src/kit), the filming (dev/film-kit.ts), the pretend computer and the hidden visitors all read the same list.
import type { Spot, Step } from "./old-photo";
export type { Spot, Step };
export type Box = { x: number; y: number; w: number; h: number };

/** One way on from a screen. The page draws its ring around the first one, and can go it for the visitor. */
export type Way = {
  /** The screen that it leads to. */
  to: string;
  /** Where the visitor has to press for it. A thumb that lands in here means it. */
  on: Box;
  /** What the hand does. The filming, the page's own hand and the hidden visitors all do the same. */
  do: Step[];
  /** The button for visitors without a mouse or a finger. Only the first way of a screen has one. */
  help?: string;
  /** No ring around it, because the place is large enough. */
  plain?: boolean;
  /** It only counts where the screen has such a colour. Nobody hits that with a thumb, so a phone leaves it out. */
  only?: (r: number, g: number, b: number) => boolean;
};
/** A screen of the real program that the teacher knows, and what there is to say about it. "{Click}" and "{click}" become "Tap" and "tap" on a phone. */
export type Scene = {
  /** One after the other. The ring comes with the last one. */
  say: string[];
  /** When they come back to it. Otherwise the last of `say`. */
  again?: string;
  /** The last of `say` once more in other words. Whoever is stuck here can ask for it. */
  tip?: string;
  /** What a friend is told about it. */
  task?: string;
  ways?: Way[];
  /** The left edge of what a phone shows. -1 is the whole screen, small as it is then. */
  look?: number;
  /** The same, but until the last of `say`: they see first what they did, and then where it goes on. */
  before?: number;
  /** Something at the very bottom is needed. A phone held upright shows the lower edge then, and not the upper one. */
  low?: true;
  /** A wrong way ends here. When the teacher has said it all, he puts the first screen back by himself. */
  back?: true;
  /** When the teacher has said it all, his own hand goes on from here. */
  then?: { to: string; do: Step[] };
  /** They have done the lesson. They may look around, and nobody puts anything back. */
  done?: boolean;
  /** What the program plays on this screen. `file`: as we filmed it, and "tape" is how it was before. `live`: in the visitor's computer it is their own work, so the sound comes from there. `then`: what the teacher says when it is over. */
  hear?: { file: string; live?: true; button: string; before?: string; then?: string };
  /** It can look different each time, so only the lesson's own reader (src/kit/<id>.tsx) knows it. */
  free?: boolean;
};
/** There is something to hear. A cloud computer has no loudspeaker, so the page follows the program's playhead and plays along. `hush`: what is written there while nobody speaks. `yours`: the same for a visitor's own recording. */
export type Sound = {
  play: Box; stop: Spot; seconds: number; hush: string; yours: string;
  /** What is said from which second on. Nothing means that nobody speaks. */
  says: [from: number, words: string][];
  /** Sentences of the film that aren't the teacher's, but a piece of the recording: from and to in seconds, and when each word begins, in ms of the recording. */
  cuts: Record<string, { from: number; to: number; words: number[] }>;
};
/** A question to one page of the program's manual. `most`: how many letters the answer may have, if not 150. */
export type Manual = { url: string; find: string; most?: number };
export type Kit = {
  id: string; title: string;
  /** The words on the button that leads here from another lesson. */
  short: string;
  program: "Writer" | "Calc" | "Draw" | "Impress" | "GIMP" | "Audacity";
  /** What the message to a friend says, and what a chat shows under a link. */
  plea: string; card: { title: string; text: string; alt: string };
  /** The film, as in the other lessons. `say` has a title card, called "card". */
  stages: Record<string, Step[]>; say: Record<string, string>; skipped: string; notes?: Record<string, string>; looks: Record<string, number>; ring?: { stage: string; from: number; to: number; at: Box };
  /** The film changes nothing on the page, so the page is kept from before it. Keeping it afterwards could be seen, if a list is open then. */
  untouched?: true;
  /** The screens. "start" is the film's last picture. */
  scenes: Record<string, Scene> & { start: Scene };
  /** The parts of the screen by which they can be told apart. */
  watch: Box[];
  sound?: Sound;
  /** Where the mouse does no harm. */
  rest: Spot;
  /** What to do in the recording. It follows a reason: "Your computer is taking too long. … for now." */
  instead: string; missed: string;
  /** The visitor's own words go into the document. `ask` stands above the box, `done` is what the teacher says about it. "day": they choose a day of the year, and it is sent as "14 March". "sign": they write with a finger or the mouse, and the way of the pen is sent, as "10,120 40,60;34,82 104,70". "voice": they speak, or bring a recording, and up to `longest` seconds of it are sent. */
  own?: { kind?: "day" | "sign" | "voice"; button: string; more: string; ask: string; title: string; example: string; put: string; longest: number; writing: string; done: string };
  /** The file that they can take home. */
  keep?: { button: string; get: string; file: string; type: string; saving: string; saved: string };
  manual: Record<string, Manual>; line: Record<string, string>;
  /** The same at home, in the programs that people have. A step can bring its line of the manual along. */
  home: { intro: string; steps: (string | [step: string, line: string])[]; others: [program: string, how: string][] };
  credits: [job: string, name: string, more: string][];
};

/** The teacher's words, for a mouse or for a finger. */
export const words = (say: string, phone: boolean) => say.replaceAll("{Click}", phone ? "Tap" : "Click").replaceAll("{click}", phone ? "tap" : "click");
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** A step has the lesson's name in front, so that no two lessons share one. */
export const stepOf = (lesson: string, scene: string) => `${lesson}:${scene}`;
export const inside = ([x, y]: Spot, b: Box) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
/** Everything that leads on from a screen: what the visitor can do, or what the teacher does. */
export const onward = ({ ways = [], then }: Scene): Way[] => { if (!then) return ways; const [, x, y] = then.do[0] as [string, number, number]; return [...ways, { ...then, on: { x: x - 9, y: y - 9, w: 18, h: 18 } }]; };
/** The way that a press on this place goes. `dot`: the colour that the screen has there. */
export const wayAt = (ways: Way[], spot: Spot, dot: () => ArrayLike<number>, near = inside) => { const here = ways.filter((w) => near(spot, w.on)); return here.find((w) => { if (!w.only) return false; const [r, g, b] = Array.from(dot()); return w.only(r, g, b); }) ?? here.find((w) => !w.only); };
export const middle = (b: Box): Spot => [Math.round(b.x + b.w / 2), Math.round(b.y + b.h / 2)];
