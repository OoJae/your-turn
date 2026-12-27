// Lesson 3: put a word behind a sail. What the teacher does, what the teacher says, and where things are on the cloud computer's 1280x720 screen.
import type { Spot, Step } from "./old-photo";
export type { Spot, Step };

export const TITLE = "Put a word behind a sail";
export const YEAR = "1973", SIZE = 380; // what the teacher writes, and how large, in the photo's own dots
export const LASSO: Spot = [856, 127], TEXT: Spot = [1252, 127], MOVE: Spot = [784, 127]; // the tools
/** The two arrows under the list, and around them, where a thumb means one of them and nothing else. */
export const UP: Spot = [925, 638], DOWN: Spot = [989, 638], NEAR = { x: 894, y: 606, w: 127, h: 64, between: 957 };
export const PHOTO = { x: 28, y: 140, w: 713, h: 454 }, SHARP = 1816 / 713; // the photo on the screen, and how many of its own dots go into one of the screen's
/** The list of layers: where its first row begins, how high a row is, and the inside of the small picture in it. */
export const ROWS = { y: 366, h: 47 }, THUMB = { x: 884, y: 4, w: 58, h: 36 };
/** Where somebody takes hold of the word, and where they let go, if the page does it for them. Anywhere on the photo will do. */
export const HOLD: Spot = [420, 330], LET_GO: Spot = [583, 330];

const sail: Spot[] = [[141, 141], [343, 141], [465, 391], [349, 512]]; // its corners, and the mast's foot
const letters = (word: string): Step[] => [...word].flatMap((c): Step[] => [["key", c], ["wait", 0.22]]);
/** The teacher's part. Film and live computer must look the same after every stage. */
export const STAGES: Record<string, Step[]> = {
  "outline": [...sail.flatMap((at): Step[] => [["click", ...at], ["wait", 0.35]]), ["key", "enter"], ["wait", 0.9]],
  "copy": [["key", "ctrl+c"], ["wait", 0.9], ["key", "ctrl+v"], ["wait", 1.1], ["key", "shift+ctrl+a"], ["wait", 0.3], ["double", 1000, 389], ["wait", 0.3], ["key", "ctrl+a"], ["key", "shift+s"], ...letters("ail"), ["key", "enter"], ["wait", 0.7]],
  "word": [["click", ...TEXT], ["wait", 0.5], ["click", 215, 141], ["wait", 0.6], ...letters(YEAR), ["wait", 0.7]],
  "your turn": [["click", ...MOVE], ["wait", 0.5], ["move", 1010, 425], ["wait", 0.9], ["move", 640, 690], ["wait", 0.9]],
};
/** The teacher's words for each stage. The film waits on a stage's last picture until there was time to read them. */
export const SAY: Record<string, string> = {
  "leader": "Watch first. Then the computer in the film is yours.",
  "leader, no computer": "Watch first. Then you try it yourself.",
  "poster": "How did the year get behind the sail? With one click, and that one is yours.",
  "open": "This is the photo without the year. The program is GIMP, and it’s free.",
  "outline": "First the sail. Its edges are straight, so I click from corner to corner.",
  "copy": "Copy, paste. Now a second sail lies exactly on top of the first one.",
  "word": "Then I write the year, in big letters.",
  "your turn": "It’s in front of the sail. That list is a pile, and the year lies on top.",
};
/** For someone who skips to the last seconds and hasn't heard anything yet. */
export const SKIPPED = "A year, a sail and a photo lie on a pile. The year should be behind the sail.";
/** Small print for people who follow along at home. */
export const NOTES: Record<string, string> = { "outline": "At the last corner, press Enter.", "copy": "I called it “Sail”, so that I can find it in the list." };
/** A phone shows less than half of the screen at a time: the left edge of what it shows, by stage or by the visitor's step. */
export const LOOK: Record<string, number> = { "open": 85, "outline": 60, "copy": 640, "word": 100, "your turn": 480, "lower": 480, "behind": 100, "pull": 165, "there": 165, "dare": 480, "raise": 480, "stacked": 165, "yours": 165, "gone": 165 };

/** GIMP's official manual about each step, as Firecrawl finds it (convex/firecrawl.ts). */
const PAGE = "https://docs.gimp.org/3.2/en/";
export const MANUAL: Record<string, { url: string; find: string }> = {
  outline: { url: `${PAGE}gimp-tool-free-select.html`, find: "How is a selection with straight lines closed?" },
  paste: { url: `${PAGE}gimp-edit-paste.html`, find: "What does the pasted section become, and where is it added?" },
  pile: { url: `${PAGE}gimp-image-combining.html`, find: "How do layers lie on top of each other?" },
  lower: { url: `${PAGE}gimp-layer-lower.html`, find: "What does the Lower Layers command do?" },
  move: { url: `${PAGE}gimp-tool-move.html`, find: "What is the Move tool used for?" },
};
/** Which of these lines goes with a stage of the film, or with a step at which the visitor is stuck. */
export const LINE: Record<string, string> = { "outline": "outline", "copy": "paste", "word": "pile", "your turn": "pile", "lower": "lower", "raise": "lower", "pull": "move" };
