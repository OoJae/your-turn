// Lesson 1: bring back an old photo. What the teacher does, what the teacher says, and where the visitor clicks.
// Everything is measured on the cloud computer's 1280x720 screen, unless it says "on the photo".
export type Step = [string, ...(string | number)[]];
export type Spot = [number, number];

export const SAIL: Spot = [287, 247], JACKET: Spot = [418, 449], OK: Spot = [1228, 639];
/** Around OK, where a thumb means OK and nothing else: the next buttons, Cancel and "Split view", begin beyond it. And the corner of the box where people look for it. */
export const NEAR_OK = { x: 1183, y: 616, w: 97, h: 77 }, OK_CORNER = { x: 1040, y: 560, w: 240, h: 160 };
export const LEVELS = { x: 753, y: 53, w: 527, h: 606, bar: 26 }; // the Levels box as it opens, and the height of its top bar
export const CANVAS = { x: 28, y: 133, w: 716, h: 470 }; // the part of GIMP's window that holds the photo
export const PHOTO = { x: 59, y: 158, w: 656, h: 418 }; // the photo in it, once it is straight and cropped
export const GREY: Spot = [36, 141]; // GIMP's own grey, beside the photo
export const SIZE = { w: 908, h: 579 }; // the same photo in its own dots
export const TOOL = { x: 766, y: 269, w: 97, h: 14 }; // GIMP's name for the tool in hand. It reads "Levels" while that box is open, wherever the box is.
export const HAIR = { x: 439, y: 552, w: 62, h: 43 }; // where the hair sticks to the slide, before the teacher's work and after undoing all of it
/** The hair's own line, seen from close up: the teacher's brush follows it, and the page draws it for a moment, because it is so thin that nobody finds it. */
export const HAIR_LINE: Spot[] = [[467, 372], [461, 404], [461, 464], [450, 498], [378, 510], [367, 481], [346, 473], [324, 481], [301, 490], [286, 481], [280, 453], [289, 427], [272, 392]];
/** One click for each kind of place, filmed for visitors without a computer. */
export const FILMED = { sail: SAIL, jacket: JACKET, sky: [600, 200], hull: [560, 425], sea: [300, 520], boat: [470, 440] } satisfies Record<Place | "jacket", Spot>;

/** The teacher's part. Film and live computer must look the same after every stage. */
export const STAGES: Record<string, Step[]> = {
  "hair": [
    ["key", "z"], ["wait", 0.3], ["drag", 382, 505, 562, 599], ["wait", 0.8], // a box with the Zoom tool
    ["key", "h"], ["wait", 0.3], ["with", "ctrl", "click", 725, 372], ["wait", 0.3], // Healing, and clean water to copy from
    ["drag", ...HAIR_LINE.flat()], ["wait", 0.7],
    ["key", "shift+ctrl+j"], ["wait", 0.9], // the whole photo again
  ],
  "straighten": [["key", "shift+m"], ["wait", 0.4], ["drag", 245, 407, 469, 399, 693, 391], ["wait", 0.5], ["click", 1016, 520], ["move", 1016, 590], ["wait", 1]],
  "crop": [
    ["click", 927, 125], ["click", 780, 321], ["wait", 0.2], // "Delete cropped pixels". Without it GIMP's dropper later reads beside the click.
    ["drag", 59, 159, 715, 577], ["wait", 0.4], ["click", 387, 368], ["wait", 0.8],
    ["key", "o"], ["wait", 0.4], // away with the Crop tool: after the lesson, a click on the photo should do no harm
  ],
  "open Levels": [["click", 322, 65], ["wait", 0.6], ["click", 350, 251], ["wait", 1.9], ["top", "Levels"], ["wait", 0.4]],
  "linear": [["click", 1042, 165], ["wait", 0.7]],
  "brighter": [["drag", 1269, 347, 1080, 347], ["wait", 0.9]],
  "your turn": [["click", 1211, 519], ["wait", 0.5], ["move", 640, 100], ["wait", 0.9]], // the grey dropper is in hand
};

/** The same work on a photo of the visitor's own. `white`: how bright its brightest dots are, from 0 to 1. The triangle goes there. */
export function ownStages(white: number): Record<string, Step[]> {
  const [, right, y, , ...rest] = STAGES.brighter[0] as [string, number, number, number, number], left = 765; // the triangle's line: 1 is at `right`, 0 at `left`
  return {
    // Whatever the visitor did: the box is closed first, the tool before it is the lesson's, and the box goes where the lesson has it, because GIMP opens it where somebody left it.
    "open Levels": [["key", "esc"], ["wait", 0.2], ["key", "o"], ["wait", 0.3], ...STAGES["open Levels"], ["place", "Levels", LEVELS.x, LEVELS.y], ["wait", 0.3]],
    "linear": STAGES.linear,
    ...(white < 0.95 && { "brighter": [["drag", right, y, Math.round(left + (right - left) * white), ...rest], ["wait", 0.9]] }),
    "your turn": STAGES["your turn"],
  };
}
/** Takes the box's work back once OK was pressed. */
export const UNDO: Step[] = [["key", "ctrl+z"], ["wait", 0.9]];
/** The teacher's words meanwhile. A stage without any goes on under the words before it. */
export const ownSay = (stage: string, white: number) => ({
  "open Levels": "The same again. Colors, then Levels.",
  "linear": white < 0.95 ? "“Linear”, and the white triangle to the left." : "“Linear”. Your photo is bright enough already.",
  "your turn": "And the grey dropper.",
} as Record<string, string>)[stage];

/** The teacher's words for each stage. The film waits on a stage's last picture until there was time to read them. */
export const SAY: Record<string, string> = {
  "leader": "Watch first. Then the computer in the film is yours.",
  "leader, no computer": "Watch first. Then you try it yourself.",
  "photo": "This photo is from 1973. These sails were white.",
  "open": "Time turned everything pink. This is GIMP, a free photo program.",
  "hair": "A hair is stuck to the old slide. I paint clean water over it.",
  "straighten": "The sea tilts. I draw along the horizon and press Straighten.",
  "crop": "Then I cut off the black edges.",
  "open Levels": "Now the pink. In the Colors menu, I open Levels.",
  "linear": "I press “linear”. Without it, the photo goes nearly black.",
  "brighter": "I drag the white triangle left. Brighter, but still pink.",
  "your turn": "I take the grey dropper. It needs something that should be white or grey.",
};
/** For someone who skips to the last seconds and hasn't heard anything yet. It stays until the visitor's turn. */
export const SKIPPED = (phone: boolean) => `This photo from 1973 has gone pink. One ${phone ? "tap" : "click"} on something white brings it back.`;
/** Small print for people who follow along at home. It never makes the film longer, so it only stands where there is time to read it. */
export const NOTES: Record<string, string> = { "hair": "My tools are on the right. Yours may be on the left." };
/** The page draws a ring around the hair, until the brush reaches it. When, in seconds from the start of the stage, and where. */
export const RING = { stage: "hair", from: 1.9, to: 5, x: 372, y: 443, rx: 138, ry: 92 };
/** A phone shows less than half of the screen at a time. It follows the teacher's hand, except here: the left edge of what it shows, by stage or by the visitor's step. */
export const LOOK: Record<string, number> = { "open": 85, "hair": 170, "brighter": 540, "click": 85, "ok": 711 }; // "brighter": the triangle, and a piece of the photo getting brighter

/** What each Undo takes away, newest first, while the visitor holds the button. */
export const UNDONE = ["Your click, and my brightness.", "The black edges are back.", "The sea tilts again.", "And the hair. That’s how it looked. Let go to bring it all back."];

/** GIMP's official manual about each step: where it stands, and what Firecrawl looks for there (convex/firecrawl.ts). */
const PAGE = "https://docs.gimp.org/3.2/en/", LEVELS_PAGE = `${PAGE}gimp-tool-levels.html`;
export const MANUAL: Record<string, { url: string; find: string }> = {
  hair: { url: `${PAGE}gimp-tool-heal.html`, find: "What is the Heal tool good for?" },
  straighten: { url: `${PAGE}gimp-tool-measure.html`, find: "Which button straightens the horizon after measuring the angle?" },
  crop: { url: `${PAGE}gimp-tool-crop.html`, find: "What is the Crop tool often used to remove?" },
  levels: { url: LEVELS_PAGE, find: "What does the Levels tool do to an image?" },
  brighter: { url: LEVELS_PAGE, find: "What are Input Levels used for?" },
  grey: { url: LEVELS_PAGE, find: "What does the clicked pixel determine when clicking the image with one of the three eye-droppers?" },
  undo: { url: `${PAGE}gimp-concepts-undo.html`, find: "What can be undone in GIMP, and how?" },
};

/** Which of these lines goes with a stage of the film, or with a step at which the visitor is stuck. */
export const LINE: Record<string, string> = { "hair": "hair", "straighten": "straighten", "crop": "crop", "open Levels": "levels", "linear": "levels", "brighter": "brighter", "your turn": "grey", "click": "grey", "own": "grey", "undo": "undo" };

export type Colour = "pink" | "white" | "green" | "other";
/** What the sail looks like now. Judged from the picture itself, never guessed from where somebody clicked. "Other" is too warm. */
export function sailColour([r, g, b]: number[]): Colour | undefined {
  if (r + g + b < 330) return; // something dark is in front of the sail
  if (r - g > 37) return "pink";
  if (g - r > 18) return "green";
  return r - g <= 7 && Math.abs(g - b) <= 14 ? "white" : "other"; // so a click on plain sea is too warm, and one on foam is not
}

const FADED = [221, 165, 155]; // the big sail in the film
export const WHITE = 0.625; // how bright a dot must be to turn white: the teacher's triangle
/** The big sail is still pink, but as dark as before the teacher brightened the photo (about 179 of 255 red). So the settings in the box are gone. */
export const dim = ([red]: number[]) => red < 200;
/** What a click on a dot of this colour does to the big sail. This is GIMP's own rule for the grey dropper (gimplevelsconfig.c), and the six clicks in FILMED came out as it says. */
export function dropper(dot: number[]): Colour {
  const light = (c: number) => Math.max(1e-5, WHITE * ((c / 255 + 0.055) / 1.055) ** 2.4), [r, g, b] = dot.map(light), grey = Math.log(0.2225 * r + 0.7169 * g + 0.0606 * b);
  return sailColour(FADED.map((c, i) => 255 * (1.055 * (light(c) ** (grey / Math.log(light(dot[i]))) / WHITE) ** (1 / 2.4) - 0.055))) ?? "other";
}
/** The filmed click that shows this answer: what it did to the colours counts first, then the place. */
export const likeness = (colour: Colour, place: Place): keyof typeof FILMED => (colour === "green" ? "jacket" : colour === "other" ? "sea" : place === "sea" ? "hull" : place);

export const within = ([x, y]: Spot, b: { x: number; y: number; w: number; h: number }) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
export const onCanvas = (spot: Spot) => within(spot, CANVAS);
/** The place on the photo, in the photo's own dots, under a place on the screen. */
export function onPhoto([x, y]: Spot): Spot | undefined {
  const u = Math.round(((x - PHOTO.x) * SIZE.w) / PHOTO.w), v = Math.round(((y - PHOTO.y) * SIZE.h) / PHOTO.h);
  return u >= 0 && v >= 0 && u < SIZE.w && v < SIZE.h ? [u, v] : undefined;
}
export type Place = "sail" | "sky" | "hull" | "sea" | "boat";
const PLACES: [Place, Spot[]][] = [ // outlines on the photo; the first that fits counts
  ["boat", [[396, 412], [452, 372], [470, 345], [526, 318], [540, 285], [566, 286], [606, 292], [628, 250], [650, 228], [700, 228], [722, 256], [760, 318], [640, 382], [500, 452], [412, 476]]],
  ["hull", [[412, 478], [520, 446], [640, 380], [754, 316], [792, 386], [792, 424], [700, 488], [600, 496], [430, 504]]],
  ["hull", [[104, 346], [253, 334], [256, 366], [140, 378], [112, 374]]],
  ["sail", [[146, 0], [402, 0], [540, 318], [470, 345], [452, 372], [402, 420], [404, 470]]],
  ["sail", [[44, 0], [84, 0], [248, 334], [116, 344]]],
];
/** What the visitor clicked, so the teacher can name it. */
export function placeAt([x, y]: Spot): Place {
  const inside = (line: Spot[]) => line.reduce((is, [a, b], i) => { const [c, d] = line[(i || line.length) - 1]; return (b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a ? !is : is; }, false);
  return PLACES.find(([, line]) => inside(line))?.[0] ?? (y < 343 ? "sky" : "sea");
}
