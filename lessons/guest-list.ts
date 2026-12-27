// Lesson 2: sort a list without wrecking it. What the teacher does, what the teacher says, and where things are on the cloud computer's 1280x720 screen.
import type { Spot, Step } from "./old-photo";
export type { Spot, Step };

export const TITLE = "Sort a list without wrecking it";
/** The guests in the order of the list (machine/list/guests.py), and what three of them can't eat. */
export const GUESTS = ["Maya", "Tunde", "Zoe", "Ada", "Leo", "Grandma Rose", "Ben", "Priya", "Ines", "Kofi", "Omar", "Hana"], HEADING = "Name";
export const FOODS = { nuts: "Zoe", milk: "Leo", fish: "Omar" } as const;
export type Food = keyof typeof FOODS;

/** The list on the screen once the first column is wide enough: where row 1 begins, how high a row is, how many are in sight, and the columns with the names and the food. */
export const ROWS = { y: 191, h: 31, n: 15 }, NAMES = { x: 37, w: 153 }, FOOD = { x: 266, w: 104 }, SEATS = { x: 192, w: 72 };
export const rowAt = (row: number) => ROWS.y + (row - 1) * ROWS.h; // the top of a row. Rows count from 1, as in the program
export const LETTER: Spot = [113, 181], SORT: Spot = [760, 69], UNDO: Spot = [457, 69], FIRST: Spot = [86, 209], EDGE: Spot = [122, 181]; // the letter above the names, "Sort Ascending", the curved arrow, the first cell, and the edge between A and B before the teacher moves it
/** The question, and its three buttons. */
export const BOX = { x: 406, y: 275, w: 470, h: 217 }, TOGETHER: Spot = [489, 466], APART: Spot = [641, 466], CANCEL: Spot = [793, 466];
/** Around the first two, where a thumb means them and nothing else. */
export const NEAR = { x: BOX.x, y: 440, w: 310, h: 52, between: 565 };
export const MENU = { x: 0, y: 28, w: 540, h: 20 }; // the names of the menus. They turn grey while the program asks something
/** The row that is still free for the visitor. */
export const FREE = GUESTS.length + 2;

/** The teacher's part. Film and live computer must look the same after every stage. */
export const STAGES: Record<string, Step[]> = {
  "widen": [["double", ...EDGE], ["wait", 0.9]],
  "heading": [["click", 17, 209], ["wait", 0.4], ["key", "ctrl+b"], ["wait", 0.8]],
  "letter": [["click", ...LETTER], ["wait", 0.9]],
  "your turn": [["click", ...SORT], ["wait", 1.2], ["move", 640, 640], ["wait", 0.8]],
};
/** The teacher's words for each stage. The film waits on a stage's last picture until there was time to read them. */
export const SAY: Record<string, string> = {
  "leader": "Watch first. Then the computer in the film is yours.",
  "leader, no computer": "Watch first. Then you try it yourself.",
  "party": "Twelve people are coming on Saturday. One of them can’t eat nuts.",
  "open": "Here they are, in LibreOffice. It’s a free office program.",
  "widen": "Grandma Rose doesn’t fit. I double-click the edge, and now she does.",
  "heading": "The top row says what is what, so it gets thick letters.",
  "letter": "I want the names from A to Z. So I click the letter above them.",
  "your turn": "And now “Sort”. But look, it’s asking me something.",
};
/** For someone who skips to the last seconds and hasn't heard anything yet. */
export const SKIPPED = "Twelve guests, one nut allergy, and one button that mixes them up.";
/** Small print for people who follow along at home. */
export const NOTES: Record<string, string> = { "letter": "It’s the same letter in Excel and in Google Sheets." };
/** A phone shows less than half of the screen at a time: the left edge of what it shows, by stage or by the visitor's step. */
export const LOOK: Record<string, number> = { "open": 0, "widen": 0, "heading": 0, "letter": 0, "choose": 300, "apart": 0, "arrow": 0, "together": 0, "sort": 420, "placed": 0 };

/** LibreOffice's own help about each step, as Firecrawl finds it (convex/firecrawl.ts). */
const PAGE = "https://help.libreoffice.org/latest/en-US/text/shared/02/12010000.html?DbPAR=CALC"; // without the last part it hides what is only true of Calc
export const MANUAL: Record<string, { url: string; find: string }> = {
  header: { url: PAGE, find: "When is the first row assumed to be the header?" },
  cell: { url: PAGE, find: "What does LibreOffice Calc automatically identify for sorting?" },
  column: { url: PAGE, find: "When does LibreOffice Calc prompt to extend the sorting to the adjacent columns?" },
};
/** Which of these lines goes with a stage of the film, or with a step at which the visitor is stuck. */
export const LINE: Record<string, string> = { "heading": "header", "letter": "cell", "your turn": "column", "choose": "column", "sort": "column" };
