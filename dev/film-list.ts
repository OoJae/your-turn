// Films the lesson "Sort a list" (dev/roll.ts), then plays three visitors, to record what each button really does, and to see that the page reads the list right.
// Usage: bun dev/film-list.ts us     Costs about three cents of free credit.
import { APART, CANCEL, FIRST, FREE, LETTER, rowAt, SORT, STAGES, TITLE, TOGETHER, UNDO, type Step } from "../lessons/guest-list";
import { desktopReady, remove, restore, screenshot } from "../spike/daytona";
import { act } from "../spike/lesson";
import type { Pixels } from "../src/live/compare";
import { atHome, picked } from "../src/list/hand";
import { asking, has, judge, learn, learnYou, read, type State } from "../src/list/read";
import { out, pixels, release, roll, sure, tests } from "./roll";
import { pack } from "./webp";

const film = await roll("-list", "guest-list", STAGES), known = learn(film.last), files: [name: string, picture: Buffer][] = [];
const away: Step[] = [["move", 640, 640], ["wait", 0.8]], sort: Step[] = [["click", ...LETTER], ["wait", 0.4], ["click", ...SORT], ["wait", 1.2]];
const check = (name: string, p: Pixels, asks: boolean, state: State, k = known, you = false) => { const l = read(p, k), is = judge(l, you), open = asking(p); console.log(name, open ? "asks" : "", is, l.names.join(" "), "|", l.foods.map((f) => f ?? "-").join(" ")); sure(open === asks && is === state, `${name} should be ${state}`); return l; };
check("film", film.last, true, "start");

async function visitor(play: (look: (name: string, ...steps: Step[]) => Promise<Pixels>) => Promise<void>) {
  const v = await restore(film.snapshot, 300);
  try { await desktopReady(v); await play(async (name, ...steps) => { await act(v, ...steps, ...away); const picture = await screenshot(v); files.push([name, picture]); if (process.env.SHOTS) await Bun.write(`${process.env.SHOTS}/${name}.png`, picture); return pixels(picture); }); } finally { await remove(v); }
}
const button = (at: readonly [number, number]): Step[] => [["click", ...at], ["wait", 1]], typing = (text: string) => [...text].map((c): Step => ["key", c === c.toLowerCase() ? c : `shift+${c.toLowerCase()}`]);
const name = (text: string, food: string): Step[] => [["click", FIRST[0], rowAt(FREE) + 15], ["wait", 0.3], ...typing(text), ["key", "tab"], ["key", "1"], ["key", "tab"], ...typing(food), ["key", "enter"], ["wait", 0.5]];
const blue = (name: string, p: Pixels, is: boolean) => sure(picked(p) === is, `${name} should ${is ? "" : "not "}have blue names`);
/** What the page needs for the recording, and the pretend computer for everything. */
const pictures = ["together", "apart"].flatMap((n) => [n, `yours-${n}`]).concat("undone", "typed", "blue", "asked", "yours-undone");
await Promise.all([
  visitor(async (look) => { // the good button, back again, and then with a name of their own
    check("together", await look("together", ...button(TOGETHER)), false, "together");
    const undone = await look("undone", ...button(UNDO)); check("undone", undone, false, "start");
    const again = await look("again", ...sort); check("again", again, true, "start"); sure(atHome(again, film.last), "the question looks different the second time");
    await look("back", ...button(CANCEL));
    const typed = await look("typed", ...name("Lara", "eggs")), you = learnYou(known, typed); sure(!!you && !you.you, "the visitor's name isn't read"); check("typed", typed, false, "start", you, true); blue("typed", typed, false);
    const chosen = await look("blue", ["click", ...LETTER], ["wait", 0.5]); check("blue", chosen, false, "start", you, true); blue("blue", chosen, true);
    const asked = await look("asked", ["click", ...SORT], ["wait", 1.2]); check("asked", asked, true, "start", you, true); sure(atHome(asked, film.last), "the question looks different with fourteen rows");
    const l = check("yours-together", await look("yours-together", ...button(TOGETHER)), false, "together", you, true); sure(has(l, "yours") === "you" && l.names[7] === "you", "the visitor's row fell apart");
  }),
  visitor(async (look) => { // the bad one, with and without a name
    const l = check("apart", await look("apart", ...button(APART)), false, "apart"); sure(has(l, "nuts") === "Hana", "somebody else has the allergy");
    check("mended", await look("mended", ...button(UNDO)), false, "start");
    const typed = await look("typed2", ...name("Lara", "eggs")), you = learnYou(known, typed); check("typed2", typed, false, "start", you, true);
    const y = check("yours-apart", await look("yours-apart", ...sort, ...button(APART)), false, "apart", you, true); sure(has(y, "nuts") === "Hana", "the nuts went elsewhere");
    check("yours-undone", await look("yours-undone", ...button(UNDO)), false, "start", you, true);
    check("a second undo", await look("undone2", ...button(UNDO), ...button(UNDO), ...button(UNDO)), false, "start"); // their row is gone
  }),
  visitor(async (look) => { // neither, or another way
    check("cancelled", await look("cancelled", ...button(CANCEL)), false, "start");
    check("by itself", await look("itself", ["click", FIRST[0], rowAt(5) + 15], ["wait", 0.3], ["click", ...SORT], ["wait", 1.2]), false, "together"); await look("back2", ...button(UNDO));
    const typed = await look("typed3", ...name("Zoe", "")), you = learnYou(known, typed); sure(you?.you === "Zoe", "a second Zoe isn't read"); check("typed3", typed, false, "start", you, true);
    const p = await look("alone", ["click", ...SORT], ["wait", 1.2]); console.log("right after typing, Sort alone:", asking(p) ? "asks" : judge(read(p, you!), true));
  }),
]);
await release("-list", TITLE, film, () => Promise.all(files.filter(([n]) => pictures.includes(n)).map(([n, picture]) => pack(picture, `${n === "together" || n === "apart" ? out : tests}/list-${n}.webp`))));
