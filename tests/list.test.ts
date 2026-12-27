// @vitest-environment node
// The lesson with the guest list: what the page reads off pictures of the real program, and what the teacher makes of it.
import { readFile } from "node:fs/promises";
import { describe, expect, test } from "vitest";
import { APART, CANCEL, FOODS, GUESTS, LETTER, SORT, TOGETHER, UNDO } from "../lessons/guest-list";
import { ListComputer, start } from "../dev/pretend-list";
import { unpack } from "../dev/webp";
import type { Pixels } from "../src/live/compare";
import { clean } from "../src/list/Cards";
import { arrow, ASKED, ALONE, BACK, CANCELLED, cancelledBlue, coach, LETTER_FIRST, mixed, onceBlue, once, placed, PLACES, type Seen, sort, type Step, WHOLE } from "../src/list/coach";
import { atHome, picked } from "../src/list/hand";
import { asking, has, judge, learn, learnYou, mine as myRow, read, YOU, YOURS } from "../src/list/read";

const see = (data: Uint8Array): Pixels => ({ data: new Uint8ClampedArray(data), width: 1280, height: 720 }), film = see(start), known = learn(film);
const real = async (name: string, folder = "dev/pictures") => see(await unpack(await readFile(`${import.meta.dirname}/../${folder}/list-${name}.webp`)));

describe("reading the list off the real screen", () => {
  test("the film's last picture: the question is open and nothing is sorted", () => { expect(asking(film)).toBe(true); expect(judge(read(film, known))).toBe("start"); expect(atHome(film, film)).toBe(true); });
  test("whole rows, or only the names", async () => {
    const [together, apart, undone] = await Promise.all([real("together", "public/film"), real("apart", "public/film"), real("undone")]);
    expect(judge(read(together, known))).toBe("together"); expect(has(read(together, known), "nuts")).toBe(FOODS.nuts);
    expect(judge(read(apart, known))).toBe("apart"); expect(has(read(apart, known), "nuts")).toBe("Hana");
    expect(judge(read(undone, known))).toBe("start"); expect(picked(undone)).toBe(true); for (const p of [together, apart, undone]) expect(asking(p)).toBe(false);
  });
  test("with the visitor's own row", async () => {
    const typed = await real("typed"), mine = learnYou(known, typed)!; expect(mine.you).toBeUndefined(); expect(judge(read(typed, known))).toBe("unclear"); expect(judge(read(typed, mine), true)).toBe("start"); expect(picked(typed)).toBe(false);
    for (const [name, state] of [["asked", "start"], ["blue", "start"], ["yours-undone", "start"], ["yours-together", "together"], ["yours-apart", "apart"]] as const) expect(judge(read(await real(name), mine), true), name).toBe(state);
    const sorted = read(await real("yours-together"), mine); expect(has(sorted, YOURS)).toBe(YOU); expect(placed(sorted.names.indexOf(YOU) + 1, sorted.names)).toBe("There you are, between Kofi and Leo.");
    expect(learnYou(known, await real("undone"))).toBeUndefined();
  });
});

describe("the pretend computer does what the real one did", () => {
  const press = (c: ListComputer, x: number, y: number) => { c.mouse(x, y, true); c.mouse(x, y, false); }, type = (c: ListComputer, text: string) => { for (const l of text) { const n = l.codePointAt(0)!, sym = n < 256 ? n : 0x1000000 + n; c.key(sym, true); c.key(sym, false); } }, ctrl = (c: ListComputer, sym: number) => { c.key(0xffe3, true); c.key(sym, true); c.key(sym, false); c.key(0xffe3, false); };
  const state = (c: ListComputer, k = known, you = false) => judge(read(see(c.picture), k), you);
  test("both buttons, undo, one undo too many, and redo", () => {
    for (const [x, is] of [[TOGETHER, "together"], [APART, "apart"]] as const) {
      const c = new ListComputer(); expect(state(c)).toBe("start"); press(c, ...x); expect(state(c)).toBe(is); expect(asking(see(c.picture))).toBe(false);
      press(c, ...UNDO); expect(state(c)).toBe("start"); expect(picked(see(c.picture))).toBe(true); press(c, ...UNDO); expect(state(c)).toBe("unclear"); ctrl(c, 0x79); expect(state(c)).toBe("start");
      press(c, ...SORT); expect(asking(see(c.picture))).toBe(true); expect(atHome(see(c.picture), film)).toBe(true); c.mouse(600, 292, true); c.mouse(700, 420, false); expect(atHome(see(c.picture), film)).toBe(false); c.key(0xff1b, true); expect(asking(see(c.picture))).toBe(false);
    }
  });
  test.each([["Lara", "eggs"], ["Ada", ""], ["Bo", "milk"], ["Zo\u00eb K.", "milk"], ["\u0410\u043d\u043d\u0430", "\u674e"]])("%s on the list", (name, food) => {
    const c = new ListComputer(); press(c, ...CANCEL); press(c, 86, 609); type(c, name); c.key(0xff09, true); type(c, "1"); c.key(0xff09, true); type(c, food); c.key(0xff0d, true);
    const mine = learnYou(known, see(c.picture))!; expect(mine.you).toBe(name === "Ada" ? "Ada" : undefined); expect(state(c, mine, true)).toBe("start");
    press(c, ...LETTER); expect(picked(see(c.picture))).toBe(true); press(c, ...SORT); press(c, ...TOGETHER); const l = read(see(c.picture), mine); expect(judge(l, true)).toBe("together"); expect(PLACES).toContain(placed(myRow(l, mine), l.names)); if (name === "Ada") expect(placed(myRow(l, mine), l.names)).toBe("There you are, between Ada and Ben.");
    press(c, ...UNDO); press(c, ...SORT); press(c, ...APART); expect(state(c, mine, true)).toBe("apart");
    for (let i = 0; i < (food ? 4 : 3); i++) press(c, ...UNDO); expect(state(c)).toBe("start"); // their row is gone again
  });
});

describe("the teacher's next words", () => {
  const seen = (s: Partial<Seen>): Seen => ({ asking: false, state: "start", picked: true, you: false, rested: false, ...s });
  const says = (step: Step, s: Partial<Seen>, phone = false) => { const a = coach(step, seen(s), phone); return a && [a.step, a.say, ...(a.then ? [a.then] : [])]; };
  test("the first try", () => {
    expect(says("choose", { asking: true })).toBeUndefined();
    expect(says("choose", { state: "together" })).toEqual(["together", WHOLE]); expect(says("choose", { state: "apart", nuts: "Hana" })).toEqual(["apart", mixed("Hana")]); expect(says("choose", {})).toEqual(["choose", CANCELLED, "ask"]);
    expect(says("choose", { state: "unclear" })).toBeUndefined();
  });
  test("the way back waits until there was time to read", () => {
    expect(says("apart", { state: "apart" })).toBeUndefined(); expect(says("apart", { state: "apart", rested: true })).toEqual(["arrow", arrow(false)]); expect(says("arrow", { state: "apart", rested: true })).toBeUndefined();
    for (const step of ["apart", "arrow"] as const) expect(says(step, {})).toEqual(["choose", BACK, "ask"]);
  });
  test("alone, with their own name on the list", () => {
    const you = true;
    expect(says("letter", { you, picked: false })).toBeUndefined(); expect(says("letter", { you })).toEqual(["sort", sort(false)]); expect(says("sort", { you })).toBeUndefined(); expect(says("sort", { you, picked: false })).toEqual(["letter", LETTER_FIRST]); expect(says("sort", { you, asking: true })).toEqual(["choose", ASKED]);
    expect(says("choose", { you, state: "together", place: 8, names: ["Name", "Ada", "Ben", "Grandma Rose", "Hana", "Ines", "Kofi", YOU, "Leo"] })).toEqual(["placed", "There you are, between Kofi and Leo."]);
    expect(says("letter", { you, state: "together" })).toEqual(["placed", ALONE]); expect(says("choose", { you, state: "apart", nuts: YOU })).toEqual(["apart", mixed(YOU)]);
    expect(says("choose", { you })).toEqual(["sort", cancelledBlue(false)]); expect(says("arrow", { you })).toEqual(["sort", onceBlue(false)]); expect(says("arrow", { you, picked: false })).toEqual(["letter", once(false)]);
  });
  test("nothing more to say at the end", () => { for (const step of ["together", "placed", "gone"] as const) for (const state of ["start", "together", "apart", "unclear"] as const) expect(says(step, { state })).toBeUndefined(); });
  test("a finger taps, and never clicks", () => { for (const [step, s] of [["apart", { state: "apart", rested: true }], ["letter", { you: true }], ["choose", { you: true }], ["arrow", { you: true, picked: false }]] as const) expect(says(step, s, true)![1]).not.toMatch(/click|press/i); });
  test("a sentence for every place on the list", () => {
    const sorted = [...GUESTS].sort((a, b) => a.localeCompare(b));
    for (let i = 0; i <= sorted.length; i++) { const names = ["Name", ...sorted.slice(0, i), YOU, ...sorted.slice(i)]; expect(PLACES).toContain(placed(i + 2, names)); }
  });
});

test("only what a name can have in it reaches the program", () => {
  expect(clean("=1+1")).toBe(""); expect(clean("=SUM(A1)")).toBe("SUMA"); expect(clean("  María-José O’Neil the third")).toBe("María-José O’Nei"); expect(clean("'Ngụyễn")).toBe("Ngụyễn"); expect(clean("李小龙")).toBe("李小龙"); expect(clean("-2")).toBe("");
});
