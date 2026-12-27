// Plays the lesson with the guest list in hidden browsers on the free pretend computer: both buttons, a name of their own, bad lines, and every way to get lost.
// Usage: bun run browser-list [words]     as with dev/browser.ts. REAL=1 takes real computers. What it needs, and more settings: dev/hidden.ts.
// STEPS=1 with SHOTS=<folder> keeps a picture of every step.
import { APART, CANCEL, FIRST, LETTER, rowAt, SORT, TOGETHER, UNDO, type Spot } from "../lessons/guest-list";
import { AGAIN, ALONE, arrow, ASKED, BACK, CANCELLED, cancelledBlue, DARE, EXCEL, FIRST as ANSWER_FIRST, letter, LETTER_FIRST, mixed, NAME, ONCE_MORE, onceBlue, OPENING, OTHER as THE_OTHER, PUT_BACK, sort, tip, TOO_FAR, WHOLE, WRITING } from "../src/list/coach";
import type { Snag } from "../src/live/desk";
import { TIME } from "../src/player/words";
import { LENT, task } from "../src/friend/words";
import { type Check as Any, HERE, LATE, LOST, Mate, NONE, play, SLOW, Visitor as Hidden } from "./hidden";

class Visitor extends Hidden {
  readonly path = "list";
  readonly help = { tip, rings: ["arrow", "letter", "sort"] as Snag[], manual: ["choose", "letter", "sort"] as Snag[] };
  private n = 0;
  /** What they see after a step: the words and buttons are in sight, and so is the place where they have to click. */
  async at(where: string, ...spots: Spot[]) {
    await this.page.waitForTimeout(this.finger ? 900 : 300); for (const s of spots) await this.sees(s, `${where}: ${s}`);
    if (process.env.SHOTS && process.env.STEPS) await this.page.screenshot({ path: `${process.env.SHOTS}/${this.page.viewportSize()!.width}x${this.page.viewportSize()!.height}-${++this.n}-${where.replace(/\W+/g, "-")}.png` });
    const s = this.sizes; this.sizes = true; await this.fits(where); this.sizes = s;
  }
  /** Every ring is around the row of this guest, or around this place. */
  async ringed([x, y]: Spot) {
    const r = await this.page.locator(".ring path").evaluateAll((all) => all.map((e) => { const a = e.getBoundingClientRect(), b = document.querySelector(".screen")!.getBoundingClientRect(); return [((a.left + a.width / 2 - b.left) / b.width) * 1280, ((a.top + a.height / 2 - b.top) / b.height) * 720]; }));
    if (r.length !== 1 || Math.abs(r[0][0] - x) > 20 || Math.abs(r[0][1] - y) > 8) throw new Error(`the ring is around ${r.map((p) => p.map(Math.round))}, not ${[x, y]}`);
  }
  /** Writes themselves on the list, from the first answer on. */
  async join(name = "Lara", food = "eggs") {
    await this.press("Add my name"); await this.hears(NAME); await this.at("own name"); await this.page.getByLabel("Name").fill(name); if (food) await this.page.getByLabel("Can’t eat").fill(food);
    await this.press("Write me in"); await this.hears(WRITING); await this.hears(letter(this.finger), 60_000); await this.at("written", LETTER);
  }
  /** Sorts it all alone, up to the question. */
  async sorts() { await this.click(LETTER); await this.hears(sort(this.finger)); await this.at("blue", SORT); await this.click(SORT); await this.hears(ASKED); await this.at("asked", TOGETHER, APART); }
}
type Check = Any<Visitor>;
const TURN = "Your turn. “Extend", THERE = "There you are,", WRAP = "That’s a wrap.", nuts = (row: number): Spot => [206, rowAt(row) + 15], sorted = (f: boolean) => [NAME, WRITING, letter(f), sort(f), ASKED];
const both = (f: boolean): string[] => [TURN, WHOLE, ...sorted(f), "There you are, between Kofi and Leo."];
/** The good button, and then the same with their own name. */
const good = async (v: Visitor) => { await v.at("choose", TOGETHER, APART); await v.click(TOGETHER); await v.hears(WHOLE, 45_000, TURN); await v.at("together"); await v.ringed(nuts(13)); await v.join(); await v.sorts(); await v.click(TOGETHER); await v.hears(THERE); await v.at("placed"); await v.ringed(nuts(8)); };
/** The bad one first, back, and then the good one. */
const bad = async (v: Visitor) => { const f = v.finger; await v.at("choose", TOGETHER, APART); await v.click(APART); await v.hears(mixed("Hana")); await v.at("apart"); await v.ringed(nuts(4)); await v.hears(arrow(f)); await v.at("arrow", UNDO); await v.ringed(UNDO); await v.click(UNDO); await v.hears(BACK); await v.hears(THE_OTHER, 60_000); await v.at("again", TOGETHER, APART); await v.click(TOGETHER); await v.hears(WHOLE); await v.at("whole"); };
const BAD = (f: boolean) => [TURN, mixed("Hana"), arrow(f), BACK, THE_OTHER, WHOLE];
const roll = async (v: Visitor, ...words: string[]) => { await v.press("Finish"); await v.hears(WRAP); await v.at("credits"); const all = await v.page.locator(".credits").innerText(); for (const w of ["LibreOffice Calc", "Expand the selection", "Convex", ...words]) if (!all.includes(w)) throw new Error(`"${w}" is not in the credits: ${all}`); };
const recorded = async (v: Visitor) => { await v.hears(LATE); await v.at("late", TOGETHER, APART); await v.click(APART); await v.hears(mixed("Hana")); await v.at("recorded apart"); await v.press("Undo that"); await v.hears(THE_OTHER); await v.click(TOGETHER); await v.hears(WHOLE); await v.at("recorded together"); };
const plain: Pick<Check, "play" | "says"> = { says: [TURN, WHOLE], play: async (v) => { await v.click(TOGETHER); await v.hears(WHOLE); } };

const checks: Check[] = [
  { name: "a mouse", says: [...both(false), EXCEL, WRAP], play: async (v) => { await good(v); await v.hears(EXCEL); await v.press("See everyone"); await v.at("poll"); if (!/you/.test(await v.page.locator(".poll .together").innerText())) throw new Error("their own first try isn't in the count"); await v.press("Back"); await roll(v, process.env.REAL ? "Daytona" : "This Mac", "first tr"); } },
  { name: "a mouse, the wrong button first", says: BAD(false), play: bad },
  { name: "a finger", phone: true, says: both(true), play: good },
  { name: "a finger, the wrong button first", phone: true, says: BAD(true), play: bad },
  { name: "a finger, in Safari's engine", safari: true, phone: true, says: both(true), play: good },
  { name: "a finger, the wrong button first, in Safari's engine", safari: true, phone: true, says: BAD(true), play: bad },
  { name: "a phone held sideways", phone: true, sideways: true, says: BAD(true), play: bad },
  ...([[375, 553], [390, 664], [360, 560], [667, 331]] as [number, number][]).flatMap((size): Check[] => [
    { name: `a small phone, ${size[0]} x ${size[1]}`, phone: true, size, says: both(true), play: good },
    { name: `a small phone, ${size[0]} x ${size[1]}, the wrong button first`, phone: true, size, says: BAD(true), play: bad },
  ]),
  ...([[1366, 625], [1100, 500], [1024, 700]] as [number, number][]).map((size, i): Check => ({ name: `a small window, ${size[0]} x ${size[1]}`, size, says: i % 2 ? BAD(false) : both(false), play: i % 2 ? bad : good })),
  { name: "thumbs beside the buttons", phone: true, says: [TURN, mixed("Hana"), arrow(true), BACK, THE_OTHER, WHOLE], play: async (v) => { await v.click([APART[0] + 40, APART[1] + 24]); await v.hears(arrow(true)); await v.page.waitForTimeout(900); await v.click([UNDO[0] - 15, UNDO[1] + 22]); await v.hears(THE_OTHER, 60_000); await v.page.waitForTimeout(900); await v.click([TOGETHER[0] - 50, TOGETHER[1] - 22]); await v.hears(WHOLE); } },
  { name: "Cancel, and Cancel again with a name", says: [TURN, CANCELLED, OPENING, WHOLE, ...sorted(false), cancelledBlue(false), ASKED, THERE], play: async (v) => { await v.click(CANCEL); await v.hears(CANCELLED); await v.hears(OPENING, 60_000, CANCELLED); await v.click(TOGETHER); await v.hears(WHOLE); await v.join(); await v.sorts(); await v.click(CANCEL); await v.hears(cancelledBlue(false)); await v.click(SORT); await v.hears(ASKED, 20_000, 1); await v.click(TOGETHER); await v.hears(THERE); } },
  { name: "one undo too many", says: [TURN, mixed("Hana"), arrow(false), "?" + BACK, "?" + TOO_FAR, THE_OTHER, WHOLE], play: async (v) => { await v.click(APART); await v.hears(arrow(false)); const at = await v.place(UNDO); await v.page.mouse.dblclick(...at); await v.hears(THE_OTHER, 60_000); await v.click(TOGETHER); await v.hears(WHOLE); } },
  { name: "too much undone, and something new", says: [TURN, mixed("Hana"), arrow(false), "?" + BACK, "?" + TOO_FAR, THE_OTHER, WHOLE], play: async (v) => { await v.click(APART); await v.hears(arrow(false)); for (let i = 0; i < 4; i++) await v.click(UNDO); await v.click([FIRST[0], rowAt(15) + 15]); await v.page.keyboard.type("q"); await v.page.keyboard.press("Enter"); await v.hears(THE_OTHER, 90_000); await v.click(TOGETHER); await v.hears(WHOLE); } },
  { name: "the other button too", says: [TURN, WHOLE, ONCE_MORE, DARE, mixed("Hana"), arrow(false), BACK, THE_OTHER, WHOLE], play: async (v) => { await v.click(TOGETHER); await v.hears(WHOLE); await v.press("Try the other button"); await v.hears(DARE, 60_000); await v.click(APART); await v.hears(arrow(false)); await v.click(UNDO); await v.hears(THE_OTHER, 60_000); await v.click(TOGETHER); await v.hears(WHOLE, 20_000, 1); await v.lacks("Try the other button"); } },
  { name: "the wrong button with a name", says: [TURN, WHOLE, ...sorted(false), "Only the names moved.", arrow(false), onceBlue(false), ASKED, THERE], play: async (v) => { await v.click(TOGETHER); await v.hears(WHOLE); await v.join(); await v.sorts(); await v.click(APART); await v.hears("Only the names moved."); await v.hears(arrow(false)); await v.click(UNDO); await v.hears(onceBlue(false)); await v.click(SORT); await v.hears(ASKED, 20_000, 1); await v.click(TOGETHER); await v.hears(THERE); } },
  ...([["Aaron", "", "There you are, right at the top, before Ada."], ["Zuzu", "milk", "There you are, at the very end, after Zoe."], ["María-José O’Neil", "crème brûlée", "There you are, between Leo and Maya."], ["Анна", "мёд", "There you are, at the very end, after Zoe."]] as const).map(([name, food, place]): Check => ({
    name: `their name is ${name}`, says: [TURN, WHOLE, ...sorted(false), place], play: async (v) => { await v.click(TOGETHER); await v.hears(WHOLE); await v.join(name, food); await v.sorts(); await v.click(TOGETHER); await v.hears(place); },
  })),
  { name: "no name, a formula for a name, and back", says: [TURN, WHOLE, NAME, WHOLE], play: async (v) => { await v.click(TOGETHER); await v.hears(WHOLE); await v.press("Add my name"); await v.hears(NAME); await v.press("Write me in"); await v.page.getByLabel("Name").pressSequentially("=1+2"); if (await v.page.getByLabel("Name").inputValue()) throw new Error("a formula can be a name"); await v.press("Write me in"); await v.page.waitForTimeout(500); await v.press("Back"); await v.hears(WHOLE, 5000, NAME); } },
  { name: "Sort without the letter", says: [TURN, WHOLE, NAME, WRITING, letter(false), ALONE], play: async (v) => { await v.click(TOGETHER); await v.hears(WHOLE); await v.join(); await v.click(SORT); await v.hears(ALONE); } },
  { name: "their row undone", says: [TURN, WHOLE, NAME, WRITING, letter(false), AGAIN, WRITING, letter(false), sort(false), LETTER_FIRST, sort(false)], play: async (v) => {
    await v.click(TOGETHER); await v.hears(WHOLE); await v.join(); for (let i = 0; i < 3; i++) await v.click(UNDO); await v.hears(AGAIN); await v.page.getByLabel("Name").fill("Bo"); await v.press("Write me in"); await v.hears(letter(false), 60_000, AGAIN); await v.click(LETTER); await v.hears(sort(false)); await v.click(FIRST); await v.hears(LETTER_FIRST); await v.click(LETTER); await v.hears(sort(false), 10_000, LETTER_FIRST);
  } },
  { name: "the question moved away, and a click beside it", says: [TURN, ANSWER_FIRST, mixed("Hana")], play: async (v) => { await v.click([700, 600]); await v.hears(ANSWER_FIRST); await v.drag([600, 292], [700, 392]); await v.page.waitForTimeout(700); await v.click([APART[0] + 100, APART[1] + 100]); await v.hears(mixed("Hana")); } },
  { name: "lost in the list", says: [TURN, WHOLE, ...sorted(false).slice(0, 3), PUT_BACK, letter(false), sort(false)], play: async (v) => { // they write over somebody else
    await v.click(TOGETHER); await v.hears(WHOLE); await v.join(); await v.click([FIRST[0], rowAt(5) + 15]); await v.page.keyboard.type("oops"); await v.page.keyboard.press("Enter"); await v.hears(PUT_BACK, 30_000); await v.hears(letter(false), 60_000, PUT_BACK); await v.click(LETTER); await v.hears(sort(false));
  } },
  { name: "a keyboard and nothing else", says: [TURN, WHOLE, ...sorted(false), THERE], play: async (v) => { const go = async (name: string) => { const b = v.page.getByRole("button", { name }); await b.focus(); await v.page.keyboard.press("Enter"); }; await go("Press “Extend selection” for me"); await v.hears(WHOLE); await go("Add my name"); await v.page.keyboard.type("Lara"); await v.page.keyboard.press("Enter"); await v.hears(letter(false), 60_000); await go("Press the letter A for me"); await v.hears(sort(false)); await go("Press Sort for me"); await v.hears(ASKED); await go("Press “Extend selection” for me"); await v.hears(THERE); } },
  ...[["with a mouse", undefined], ["on a phone, 390 x 844", undefined], ["on a phone, 375 x 553", [375, 553]], ["on a phone, 667 x 331", [667, 331]]].map(([where, size]): Check => { const p = where !== "with a mouse"; return {
    name: `stuck ${where}`, phone: p, size: size as [number, number] | undefined, says: [TURN, tip("choose", p), WHOLE, NAME, WRITING, letter(p), tip("letter", p), sort(p), tip("sort", p), ASKED, "Only the names moved.", arrow(p), tip("arrow", p), onceBlue(p)],
    play: async (v) => { await v.stuck("choose"); await v.click(TOGETHER); await v.hears(WHOLE); await v.join(); await v.stuck("letter"); await v.click(LETTER); await v.hears(sort(p)); await v.stuck("sort"); await v.page.waitForTimeout(700); await v.click(SORT); await v.hears(ASKED); await v.page.waitForTimeout(700); await v.click(APART); await v.hears(arrow(p)); await v.stuck("arrow"); await v.page.waitForTimeout(700); await v.click(UNDO); await v.hears(onceBlue(p)); },
  }; }),
  ...[["for a mouse", false], ["for a phone", true]].map(([who, p]): Check => ({
    name: `a friend clicks ${who}`, phone: !!p, says: [TURN, WHOLE, NAME, WRITING, letter(!!p), sort(!!p)],
    play: async (v) => {
      const friend = await Mate.come(v, await v.asks()); await friend.hears(task("choose", false)); await friend.moves(TOGETHER); await v.meets(TOGETHER); await v.click(TOGETHER); await v.hears(WHOLE); await friend.hears(task("together", false));
      await v.join(); await friend.hears(task("letter", false)); await v.press("Let your friend click"); await friend.hears(LENT); await friend.click(LETTER); await v.hears(sort(!!p));
    },
  })),
  { name: "no computer at all", house: true, lines: ["never"], says: [LATE, mixed("Hana"), THE_OTHER, WHOLE, NONE, WRAP], play: async (v) => { await recorded(v); await v.hears(NONE, 80_000); await v.press("Finish"); await v.hears(WRAP); const all = await v.page.locator(".credits").innerText(); if (/Daytona|noVNC/.test(all) || !all.includes("in a recording")) throw new Error(`the credits name what never ran: ${all}`); } },
  { name: "no computer at all, on a small phone", phone: true, size: [375, 553], lines: ["never"], says: [LATE, mixed("Hana"), THE_OTHER, WHOLE], play: recorded },
  { name: "nothing but wrong computers", lines: ["wrong"], says: [LATE, mixed("Hana"), THE_OTHER, WHOLE], play: recorded },
  { name: "a computer that comes late", lines: ["late"], says: [LATE, mixed("Hana"), THE_OTHER, WHOLE, HERE, ...both(false)], play: async (v) => { await recorded(v); await v.hears(HERE); await v.press("Your computer is ready"); await v.hears(TURN); await good(v); } },
  { name: "a wrong computer, then a right one", lines: ["wrong", ""], ...plain },
  { name: "a far line, a second for every answer", lines: ["far1"], slow: true, says: both(false), play: good },
  { name: "a line that is 4 s late", lines: ["slow4"], slow: true, says: BAD(false), play: bad },
  { name: "a thin line", lines: ["thin"], slow: true, says: both(false), play: good },
  { name: "a click that gets lost", lines: ["deaf"], says: [TURN, WHOLE], play: async (v) => { await v.click(TOGETHER); await v.page.waitForTimeout(4000); await v.click(TOGETHER); await v.hears(WHOLE); } },
  { name: "a line that drops", lines: ["drop"], says: [TURN, LOST, TURN, WHOLE, ...sorted(false), THERE], play: async (v) => { await v.click(TOGETHER); await v.hears(LOST, 20_000); await v.hears(WHOLE, 20_000, LOST); await v.join(); await v.sorts(); await v.click(TOGETHER); await v.hears(THERE); } },
  ...[["asks again", 1200], ["asks again, a moment later", 2600]].map(([when, ms]): Check => ({ name: `a line that breaks while the teacher ${when}`, lines: ["keep"], says: [TURN, WHOLE, ONCE_MORE, LOST, ONCE_MORE, DARE, mixed("Hana")], play: async (v) => { await v.click(TOGETHER); await v.hears(WHOLE); await v.press("Try the other button"); await v.page.waitForTimeout(ms as number); await v.page.evaluate(() => (window as any).computer.close()); await v.hears(DARE, 90_000); await v.click(APART); await v.hears(mixed("Hana")); } })),
  { name: "a line that breaks while the teacher writes", lines: ["keep"], says: [TURN, WHOLE, NAME, WRITING, LOST, WRITING, letter(false), sort(false), ASKED, THERE], play: async (v) => { await v.click(TOGETHER); await v.hears(WHOLE); await v.press("Add my name"); await v.page.getByLabel("Name").fill("Lara"); await v.press("Write me in"); await v.hears(WRITING); await v.page.waitForTimeout(3500); await v.page.evaluate(() => (window as any).computer.close()); await v.hears(letter(false), 90_000); await v.sorts(); await v.click(TOGETHER); await v.hears(THERE); } },
  { name: "a line that dies without a word", lines: ["dead"], says: [TURN, SLOW, LOST, TURN], play: async (v) => { await v.click(APART); await v.hears(LOST, 40_000); await v.hears(TURN, 40_000, LOST); } }, // the pretend computer forgot the click
  { name: "time runs out while they write their name", says: [TURN, WHOLE, NAME, TIME], play: async (v) => { await v.click(TOGETHER); await v.hears(WHOLE); await v.press("Add my name"); await v.hears(NAME); await v.hurry(4); await v.hears(TIME, 15_000); await v.page.waitForTimeout(500); if (await v.page.locator("#row14").count()) throw new Error("the form is still there"); } },
  { name: "time runs out while the teacher asks again", says: [TURN, CANCELLED, "?" + OPENING, TIME], play: async (v) => { await v.click(CANCEL); await v.hears(CANCELLED); await v.hurry(1); await v.hears(TIME, 15_000); } },
  { name: "Skip in the middle of the film", watch: true, ...plain },
  {
    name: "the teacher's voice, from the first second to the credits", voice: "film", says: [...BAD(false), ...sorted(false), "There you are, between Kofi and Leo.", EXCEL, WRAP],
    play: async (v) => {
      const next = async (words: string, again?: string) => { await v.hears(words, 60_000, again); await v.listens(); };
      await v.listens(); await v.click(APART); await next(mixed("Hana")); await next(arrow(false)); await v.click(UNDO); await next(BACK); await next(THE_OTHER); await v.click(TOGETHER); await next(WHOLE);
      await v.press("Add my name"); await next(NAME); await v.page.getByLabel("Name").fill("Lara"); await v.press("Write me in"); await next(letter(false)); await v.click(LETTER); await next(sort(false)); await v.click(SORT); await next(ASKED); await v.click(TOGETHER); await next(THERE); await next(EXCEL);
      await v.press("Finish"); await next(WRAP); await v.heardAll(["Hold on.", "Your click is on its way."]);
      const roll = await v.page.locator(".credits").innerText(); if (!/an AI voice, \d\d sentences/.test(roll)) throw new Error(`the voice is not in the credits: ${roll}`);
    },
  },
  ...[["the teacher's voice on a phone, switched on and off in the turn", false], ["the teacher's voice on a phone, in Safari's engine", true]].map(([name, safari]) => ({
    name, safari, voice: "turn", phone: true, says: [TURN, mixed("Hana"), arrow(true), BACK, THE_OTHER],
    play: async (v) => {
      const number = () => v.page.evaluate(() => (window as any).spoken.length);
      if (await number()) throw new Error("the teacher speaks before anybody asked for it");
      await v.press("Sound: hear the teacher"); await v.listens(); await v.click(APART); await v.hears(mixed("Hana")); await v.listens();
      await v.press("AI voice on"); const before = await number(); if (!(await v.page.evaluate(() => (window as any).voice.paused))) throw new Error("the voice goes on after it was switched off");
      await v.hears(arrow(true)); await v.page.waitForTimeout(900); await v.click(UNDO); await v.hears(THE_OTHER, 60_000); await v.page.waitForTimeout(1200); if ((await number()) !== before) throw new Error("the teacher goes on speaking");
    },
  }) as Check),
];
await play(checks, (page, finger, real) => new Visitor(page, finger, real), []);
process.exit();
