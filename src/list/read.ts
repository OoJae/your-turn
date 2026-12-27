// Reads the guest list off the real screen, so that the teacher only says what is really there. No program in the computer tells the page anything.
// It knows the names by their shapes: the film's last picture shows every name in its own row, so that is where the shapes come from.
import { FOOD, FOODS, FREE, GUESTS, HEADING, MENU, NAMES, rowAt, ROWS, type Food } from "../../lessons/guest-list";
import type { Pixels } from "../live/compare";

/** The dark dots of one cell. Cells are white, light blue or framed, so what counts is how much darker a dot is than most of its row. */
export type Shape = { dots: Uint8Array; n: number };
const INSET = 4; // dots above and below that belong to the lines between the rows
function shape({ data, width }: Pixels, row: number, { x, w }: { x: number; w: number }): Shape {
  const h = ROWS.h - 2 * INSET, dots = new Uint8Array(w * h), top = rowAt(row) + INSET; let n = 0;
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    const i = ((top + v) * width + x + u) * 4, least = Math.min(data[i + 1], data[i + 2]); // blue cells and red letters: green and blue tell both from the background
    if (least < 130) { dots[v * w + u] = 1; n++; }
  }
  return { dots, n };
}
/** How much two shapes have in common: 1 is all. Letters on a slow line are a little blurred. */
const alike = (a: Shape, b: Shape) => { let both = 0; for (let i = 0; i < a.dots.length; i++) both += a.dots[i] & b.dots[i]; return (2 * both) / Math.max(1, a.n + b.n); };
const SURE = 0.8, EMPTY = 8; // dots: fewer than this, and nothing is written there
const best = <K extends string>(s: Shape, known: [K, Shape][]) => { let is: K | undefined, most = SURE; for (const [k, k2] of known) { const m = alike(s, k2); if (m > most) { most = m; is = k; } } return is; };

export const YOU = "you", YOURS = "yours"; // the visitor's own row
export type Known = { names: [string, Shape][]; foods: [string, Shape][]; you?: string }; // `you`: whose name looks just like the visitor's
/** What the names and the food look like, from the film's last picture. */
export const learn = (film: Pixels): Known => ({
  names: [[HEADING, shape(film, 1, NAMES)], ...GUESTS.map((g, i): [string, Shape] => [g, shape(film, i + 2, NAMES)])],
  foods: Object.entries(FOODS).map(([food, who]) => [food, shape(film, GUESTS.indexOf(who) + 2, FOOD)]),
});
/** The same with the visitor's own row in it, once the computer has written it. Undefined as long as nothing stands there. */
export function learnYou(known: Known, screen: Pixels): Known | undefined {
  const name = shape(screen, FREE, NAMES), food = shape(screen, FREE, FOOD); if (name.n < EMPTY) return;
  const names = known.names.filter(([k]) => k !== YOU), foods = known.foods.filter(([k]) => k !== YOURS), you = best(name, names);
  return { you, names: you ? names : [...names, [YOU, name]], foods: food.n < EMPTY || best(food, foods) ? foods : [...foods, [YOURS, food]] };
}

/** Whether the program is waiting for an answer: then the names of its menus are grey. */
export function asking({ data, width }: Pixels) {
  let dark = 0; for (let y = MENU.y; y < MENU.y + MENU.h; y++) for (let x = MENU.x; x < MENU.x + MENU.w; x++) if (data[(y * width + x) * 4 + 1] < 100) dark++;
  return dark < 40;
}

/** What stands in each row, from the first on. `undefined`: nothing, "?": something we don't know. */
export type List = { names: (string | undefined)[]; foods: (string | undefined)[] };
export function read(screen: Pixels, { names, foods }: Known): List {
  const all = (cell: { x: number; w: number }, known: [string, Shape][]) => Array.from({ length: ROWS.n }, (_, i) => { const s = shape(screen, i + 1, cell); return s.n < EMPTY ? undefined : best(s, known) ?? "?"; });
  return { names: all(NAMES, names), foods: all(FOOD, foods) };
}

/** start: nobody has sorted yet. together: sorted, and every row stayed whole. apart: only the names moved. */
export type State = "start" | "together" | "apart" | "unclear";
export function judge({ names, foods }: List, you = false): State {
  const people = names.slice(0, GUESTS.length + 1 + Number(you)), order = [HEADING, ...GUESTS], start = order.every((g, i) => names[i] === g);
  if (people.includes(undefined) || people.includes("?") || names.slice(people.length).some(Boolean)) return "unclear";
  const whole = (Object.keys(FOODS) as Food[]).every((f) => foods.some((is, i) => is === f && names[i] === FOODS[f])); // the visitor may not drink milk either
  if (start) return whole ? "start" : "unclear";
  if (whole && names[0] === HEADING) return "together";
  return (Object.keys(FOODS) as Food[]).every((f) => foods.includes(f)) ? "apart" : "unclear";
}
/** The row where the visitor stands now. If somebody else has the same name, theirs is the last one, because it was written last. */
export const mine = ({ names }: List, { you = YOU }: Known) => names.lastIndexOf(you) + 1;
/** Who stands beside this food now. */
export const has = ({ names, foods }: List, food: string) => names[foods.indexOf(food)];
