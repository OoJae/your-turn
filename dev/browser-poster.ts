// Plays the lesson with the sail in hidden browsers on the free pretend computer: the arrow, the pull, a word of their own, bad lines, and every way to get lost.
// Usage: bun run browser-poster [words]     as with dev/browser.ts. REAL=1 takes real computers. What it needs, and more settings: dev/hidden.ts.
// STEPS=1 with SHOTS=<folder> keeps a picture of every step.
import { DOWN, HOLD, LET_GO, UP, type Spot } from "../lessons/poster";
import { AGAIN, BEHIND, DARE, FRONT, FURTHER, LATE as LATE_SAVE, OPENING, OUT, PULL, PUT_BACK, RECORDED, REDO, SAVED, SAVING, STACKED, THERE, tip, TOO_FAR, TOO_HIGH, UNDER, WORD, WRITING, WRONG, YOURS } from "../src/poster/coach";
import type { Snag } from "../src/live/desk";
import { TIME } from "../src/player/words";
import { LENT, task } from "../src/friend/words";
import { type Check as Any, HERE, LATE, LOST, Mate, NONE, play, Visitor as Hidden } from "./hidden";

class Visitor extends Hidden {
  readonly path = "poster";
  readonly help = { tip, rings: ["lower", "raise"] as Snag[], manual: ["lower", "pull", "raise"] as Snag[] };
  private n = 0;
  /** What they see after a step: the words and buttons are in sight, and so is the place that they need. */
  async at(where: string, ...spots: Spot[]) {
    await this.page.waitForTimeout(this.finger ? 900 : 300); for (const s of spots) await this.sees(s, `${where}: ${s}`);
    if (process.env.SHOTS && process.env.STEPS) await this.page.screenshot({ path: `${process.env.SHOTS}/${this.page.viewportSize()!.width}x${this.page.viewportSize()!.height}-${String(++this.n).padStart(2, "0")}-${where.replace(/\W+/g, "-")}.png` });
    const s = this.sizes; this.sizes = true; await this.fits(where); this.sizes = s;
  }
  /** Pulls at the photo, with the mouse or with a finger, so many of the screen's dots to the right. Safari's engine knows no finger that moves here. */
  async pull(by: number, from: Spot = HOLD) { const to: Spot = [from[0] + by, from[1]]; if (this.finger && this.real) await this.swipe(from, to); else await this.drag(from, to); }
  /** From the first click to the poster with the year. */
  async year() { const f = this.finger; await this.at("lower", DOWN); await this.click(DOWN); await this.hears(BEHIND); await this.at("behind"); await this.hears(PULL); await this.at("pull", HOLD, LET_GO); await this.pull(LET_GO[0] - HOLD[0]); await this.hears(THERE); await this.at("there"); if (!f) await this.lacks("Pull it for me"); }
  /** The same arrow once more, and back up. */
  async deeper() { const f = this.finger; await this.hears(DARE(f)); await this.at("dare", DOWN); await this.click(DOWN); await this.hears(UNDER(f)); await this.at("raise", UP); await this.click(UP); await this.hears(STACKED); await this.at("stacked"); }
  /** A word of their own, up to where they can pull it. */
  async write(word = "LAGOS", again = false) { await this.press(again ? "Another word" : "Put my own word there"); await this.hears(WORD, 45_000, again ? 1 : 0); await this.at("own word"); await this.page.getByLabel("Behind the sail").fill(word); await this.press("Put it there"); await this.hears(YOURS, 60_000, again ? 1 : 0); await this.at("yours", HOLD); }
  /** GIMP saves the poster, and the page shows it. */
  async keeps() {
    await this.press("Keep this poster"); await this.hears(SAVED, 60_000); await this.page.locator(".mine-poster img").waitFor(); await this.at("own poster");
    const size = await this.page.locator(".mine-poster img").evaluate(async (i: HTMLImageElement) => { await i.decode(); return [i.naturalWidth, i.naturalHeight]; }); if (size[0] < 1000 || size[1] < 600) throw new Error(`the poster is only ${size}`);
  }
}
type Check = Any<Visitor>;
const TURN = "Your turn. ", WRAP = "That’s a wrap.", year = (_: boolean) => [TURN, BEHIND, PULL, THERE], deeper = (f: boolean) => [DARE(f), UNDER(f), STACKED], own = [WORD, WRITING, YOURS];
const all = (f: boolean) => [...year(f), ...deeper(f), ...own, SAVING, SAVED, WRAP];
const roll = async (v: Visitor, ...words: string[]) => { await v.press("Finish"); await v.hears(WRAP); await v.at("credits"); const all = await v.page.locator(".credits").innerText(); for (const w of ["GIMP", "Send Backward", "Mike Lien", "Convex", ...words]) if (!all.includes(w)) throw new Error(`"${w}" is not in the credits: ${all}`); };
/** The whole lesson, up to the credits, with the poster still there to keep. */
const whole = async (v: Visitor) => { await v.year(); await v.deeper(); await v.write(); await v.pull(20); await v.page.waitForTimeout(1200); await v.keeps(); await roll(v, process.env.REAL ? "Daytona" : "This Mac"); if (!(await v.page.getByText(/^(Download|Keep) my poster$/).count())) throw new Error("the poster is gone with the computer"); };
const recorded = async (v: Visitor) => { const f = v.finger; await v.hears(LATE); await v.at("late", DOWN); await v.click(DOWN); await v.hears(RECORDED(f)); await v.at("recorded behind", HOLD); await v.click(HOLD); await v.hears(OUT); await v.at("recorded out"); };
const plain: Pick<Check, "play" | "says"> = { says: [TURN, BEHIND], play: async (v) => { await v.click(DOWN); await v.hears(BEHIND); } };

const checks: Check[] = [
  { name: "a mouse", says: all(false), play: async (v) => { await v.year(); await v.deeper(); await v.press("See everyone"); await v.at("fleet"); if ((await v.page.locator(".fleet .yours").count()) !== 1) throw new Error("their own boat isn't in the fleet"); await v.press("Back"); await v.write(); await v.pull(20); await v.page.waitForTimeout(1200); await v.keeps(); const [file] = await Promise.all([v.page.waitForEvent("download"), v.page.getByText("Download my poster").click()]); if (file.suggestedFilename() !== "my-poster.jpg") throw new Error(`the file is called ${file.suggestedFilename()}`); if (process.env.SHOTS) await file.saveAs(`${process.env.SHOTS}/my-poster.jpg`); await roll(v, process.env.REAL ? "Daytona" : "This Mac", "boat"); } },
  { name: "a finger", phone: true, says: all(true), play: whole },
  { name: "a finger, in Safari's engine", safari: true, phone: true, says: all(true), play: whole },
  { name: "a mouse, in Safari's engine", safari: true, says: all(false), play: whole },
  { name: "a phone held sideways", phone: true, sideways: true, says: all(true), play: whole },
  ...([[375, 553], [390, 664], [360, 560], [667, 331]] as [number, number][]).map((size): Check => ({ name: `a small phone, ${size[0]} x ${size[1]}`, phone: true, size, says: all(true), play: whole })),
  ...([[1366, 625], [1100, 500], [1024, 700]] as [number, number][]).map((size): Check => ({ name: `a small window, ${size[0]} x ${size[1]}`, size, says: all(false), play: whole })),
  { name: "thumbs beside the arrows", phone: true, says: [...year(true), ...deeper(true)], play: async (v) => { await v.page.waitForTimeout(900); await v.click([DOWN[0] + 24, DOWN[1] + 22]); await v.hears(PULL); await v.page.waitForTimeout(900); await v.pull(163); await v.hears(DARE(true)); await v.page.waitForTimeout(900); await v.click([DOWN[0] - 24, DOWN[1] - 24]); await v.hears(UNDER(true)); await v.page.waitForTimeout(700); await v.click([UP[0] - 22, UP[1] + 20]); await v.hears(STACKED); } },
  { name: "pulled before the click", says: [TURN, FRONT, BEHIND, PULL, FURTHER, THERE], play: async (v) => { await v.pull(60); await v.hears(FRONT); await v.click(DOWN); await v.hears(PULL); await v.pull(30); await v.hears(FURTHER); await v.pull(80); await v.hears(THERE); } },
  { name: "readable at once", says: [TURN, FRONT, BEHIND, THERE], play: async (v) => { await v.pull(160); await v.hears(FRONT); await v.click(DOWN); await v.hears(BEHIND); await v.hears(THERE); } },
  { name: "too little, too far, and back", says: [TURN, BEHIND, PULL, FURTHER, TOO_FAR, THERE], play: async (v) => { await v.click(DOWN); await v.hears(PULL); await v.pull(40); await v.hears(FURTHER); await v.pull(260); await v.hears(TOO_FAR); await v.pull(-140); await v.hears(THERE); } },
  { name: "held still in the middle of the pull", says: [TURN, BEHIND, PULL, THERE], play: async (v) => { await v.click(DOWN); await v.hears(PULL); const m = v.page.mouse; await m.move(...(await v.place(HOLD))); await m.down(); await m.move(...(await v.place([HOLD[0] + 60, HOLD[1]])), { steps: 5 }); await v.page.waitForTimeout(4000); await m.move(...(await v.place(LET_GO)), { steps: 5 }); await m.up(); await v.hears(THERE); } },
  { name: "two clicks at once", says: [TURN, UNDER(false), AGAIN, THERE], play: async (v) => { const at = await v.place(DOWN); await v.page.mouse.dblclick(...at); await v.hears(UNDER(false)); await v.click(UP); await v.hears(AGAIN); await v.pull(163); await v.hears(THERE); } },
  { name: "up too far", says: [...year(false), "?" + DARE(false), TOO_HIGH(false), BEHIND, THERE], play: async (v) => { await v.click(DOWN); await v.hears(PULL); await v.pull(163); await v.hears(THERE); await v.click(UP); await v.hears(TOO_HIGH(false)); await v.click(DOWN); await v.hears(BEHIND, 20_000, 1); await v.hears(THERE, 20_000, 1); } },
  { name: "the sail pulled away", says: [TURN, BEHIND, PULL, WRONG, REDO(false), BEHIND, PULL, THERE], play: async (v) => { await v.click(DOWN); await v.hears(PULL); await v.click([1000, 389]); await v.page.waitForTimeout(500); await v.pull(-90); await v.hears(WRONG); await v.hears(REDO(false), 60_000); await v.page.waitForTimeout(500); await v.click(DOWN); await v.hears(PULL, 20_000, 1); await v.pull(163); await v.hears(THERE); } },
  { name: "the pile in another order", says: [TURN, BEHIND, PULL, UNDER(false), PUT_BACK, REDO(false), BEHIND], play: async (v) => { await v.click(DOWN); await v.hears(PULL); await v.click([1000, 483]); await v.click(UP); await v.hears(UNDER(false)); await v.click(UP); await v.hears(PUT_BACK, 30_000); await v.hears(REDO(false), 60_000); await v.page.waitForTimeout(500); await v.click(DOWN); await v.hears(BEHIND, 20_000, 1); } },
  { name: "the sail pulled away under their own word", says: [...year(false), ...own, WRONG, YOURS], play: async (v) => { await v.year(); await v.write(); await v.click([1000, 389]); await v.page.waitForTimeout(500); await v.pull(-90); await v.hears(WRONG); await v.hears(YOURS, 60_000, WRONG); } },
  ...["Ọlámidé", "Mum & Dad", "x", "2026!"].map((word): Check => ({ name: `their word is ${word}`, says: [...year(false), ...own, SAVING, SAVED], play: async (v) => { await v.year(); await v.write(word); await v.keeps(); } })),
  { name: "another word, and both posters", says: [...year(false), ...own, SAVING, SAVED, ...own, UNDER(false), STACKED, SAVING, SAVED, YOURS], play: async (v) => { await v.year(); await v.write(); await v.keeps(); await v.write("ROSE", true); await v.click(DOWN); await v.hears(UNDER(false)); await v.click(UP); await v.hears(STACKED); await v.press("Keep this poster"); await v.hears(SAVED, 60_000, 1); await v.press("Back to GIMP"); await v.hears(YOURS, 5000, 2); } },
  { name: "no word, a long one, and back", says: [...year(false), WORD, THERE], play: async (v) => { await v.year(); await v.press("Put my own word there"); await v.hears(WORD); await v.press("Put it there"); const field = v.page.getByLabel("Behind the sail"); await field.pressSequentially("<b>abcdefghijklmnop"); if ((await field.inputValue()) !== "babcdefghijk") throw new Error(`the field holds "${await field.inputValue()}"`); await v.press("Back"); await v.hears(THERE, 5000, WORD); } },
  { name: "a keyboard and nothing else", says: [...year(false), ...deeper(false), ...own], play: async (v) => { const go = async (name: string) => { const b = v.page.getByRole("button", { name }); await b.focus(); await v.page.keyboard.press("Enter"); }; await go("Click it for me"); await v.hears(PULL); await go("Pull it for me"); await v.hears(DARE(false)); await go("Click it for me"); await v.hears(UNDER(false)); await go("Click it for me"); await v.hears(STACKED); await go("Put my own word there"); await v.hears(WORD); await v.page.keyboard.type("LAGOS"); await v.page.keyboard.press("Enter"); await v.hears(YOURS, 60_000); } },
  ...[["with a mouse", undefined], ["on a phone, 390 x 844", undefined], ["on a phone, 375 x 553", [375, 553]], ["on a phone, 667 x 331", [667, 331]]].map(([where, size]): Check => { const p = where !== "with a mouse"; return {
    name: `stuck ${where}`, phone: p, size: size as [number, number] | undefined, says: [TURN, tip("lower", p), BEHIND, PULL, tip("pull", p), THERE, DARE(p), UNDER(p), tip("raise", p), STACKED],
    play: async (v) => { await v.stuck("lower"); await v.page.waitForTimeout(700); await v.click(DOWN); await v.hears(PULL); await v.stuck("pull"); await v.pull(163); await v.hears(DARE(p)); await v.page.waitForTimeout(700); await v.click(DOWN); await v.hears(UNDER(p)); await v.stuck("raise"); await v.page.waitForTimeout(700); await v.click(UP); await v.hears(STACKED); },
  }; }),
  ...[["for a mouse", false], ["for a phone", true]].map(([who, p]): Check => ({
    name: `a friend pulls ${who}`, phone: !!p, says: [TURN, BEHIND, PULL, THERE],
    play: async (v) => { const friend = await Mate.come(v, await v.asks()); await friend.hears(task("lower", false)); await friend.moves(DOWN); await v.meets(DOWN); await v.click(DOWN); await v.hears(PULL); await friend.hears(task("pull", false)); await v.press("Let your friend click"); await friend.hears(LENT); await friend.drag(HOLD, LET_GO); await v.hears(THERE); },
  })),
  { name: "no computer at all", house: true, lines: ["never"], says: [LATE, RECORDED(false), OUT, UNDER(false), STACKED, NONE, WRAP], play: async (v) => { await recorded(v); await v.click(DOWN); await v.hears(UNDER(false)); await v.click(UP); await v.hears(STACKED); await v.hears(NONE, 80_000); await v.press("Finish"); await v.hears(WRAP); const all = await v.page.locator(".credits").innerText(); if (/Daytona|noVNC/.test(all) || !all.includes("in a recording")) throw new Error(`the credits name what never ran: ${all}`); } },
  { name: "no computer at all, on a small phone", phone: true, size: [375, 553], lines: ["never"], says: [LATE, RECORDED(true), OUT], play: recorded },
  { name: "nothing but wrong computers", lines: ["wrong"], says: [LATE, RECORDED(false), OUT], play: recorded },
  { name: "a computer that comes late", lines: ["late"], says: [LATE, RECORDED(false), OUT, HERE, ...year(false)], play: async (v) => { await recorded(v); await v.hears(HERE); await v.press("Your computer is ready"); await v.hears(TURN); await v.year(); } },
  { name: "a wrong computer, then a right one", lines: ["wrong", ""], ...plain },
  { name: "a far line, a second for every answer", lines: ["far1"], slow: true, says: all(false), play: whole },
  { name: "a line that is 4 s late", lines: ["slow4"], slow: true, says: [...year(false), ...own], play: async (v) => { await v.year(); await v.write(); } },
  { name: "a thin line", lines: ["thin"], slow: true, says: all(false), play: whole },
  { name: "a click that gets lost", lines: ["deaf"], ...plain, play: async (v) => { await v.click(DOWN); await v.page.waitForTimeout(4000); await v.click(DOWN); await v.hears(BEHIND); } },
  { name: "a line that drops", lines: ["drop"], says: [TURN, LOST, "?" + TURN, BEHIND, PULL, THERE], play: async (v) => { await v.click(DOWN); await v.hears(LOST, 20_000); await v.hears(BEHIND, 20_000, LOST); await v.hears(PULL); await v.pull(163); await v.hears(THERE); } },
  { name: "a line that breaks while GIMP writes", lines: ["keep"], rooms: ["cut", ""], says: [...year(false), WORD, WRITING, YOURS], play: async (v) => { await v.year(); await v.write(); } },
  { name: "time runs out while they think of a word", says: [...year(false), WORD, TIME], play: async (v) => { await v.year(); await v.press("Put my own word there"); await v.hears(WORD); await v.hurry(4); await v.hears(TIME, 15_000); await v.page.waitForTimeout(500); if (await v.page.locator("#word").count()) throw new Error("the form is still there"); } },
  { name: "time runs out before they keep it", says: [...year(false), ...own, LATE_SAVE, SAVED, TIME], play: async (v) => { await v.year(); await v.write(); await v.hurry(12); await v.hears(SAVED, 15_000); await v.hears(TIME, 30_000); if (!(await v.page.getByText("Download my poster").count())) throw new Error("the poster is gone"); } },
  { name: "Skip in the middle of the film", watch: true, ...plain },
  {
    name: "the teacher's voice, from the first second to the credits", voice: "film", says: all(false),
    play: async (v) => {
      const next = async (words: string) => { await v.hears(words, 60_000); await v.listens(); };
      await v.listens(); await v.click(DOWN); await next(BEHIND); await next(PULL); await v.pull(163); await next(THERE); await next(DARE(false)); await v.click(DOWN); await next(UNDER(false)); await v.click(UP); await next(STACKED);
      await v.press("Put my own word there"); await next(WORD); await v.page.getByLabel("Behind the sail").fill("LAGOS"); await v.press("Put it there"); await next(WRITING); await next(YOURS); await v.press("Keep this poster"); await next(SAVED); await v.press("Finish"); await next(WRAP); await v.heardAll(["Hold on.", "Your click is on its way."]);
      const roll = await v.page.locator(".credits").innerText(); if (!/an AI voice, \d\d sentences/.test(roll)) throw new Error(`the voice is not in the credits: ${roll}`);
    },
  },
];
await play(checks, (page, finger, real) => new Visitor(page, finger, real), []);
process.exit();
