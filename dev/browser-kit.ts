// Plays a lesson that is a list of screens in hidden browsers on the free pretend computer. It reads the same list as the page (lessons/shelf.ts), so every lesson is checked in the same ways.
// Usage: bun dev/browser-kit.ts picture [words]     as with dev/browser.ts. REAL=1 takes real computers. TROUBLE=1 adds bad lines and late computers, which are the same in every lesson. What it needs, and more settings: dev/hidden.ts.
// STEPS=1 with SHOTS=<folder> keeps a picture of every step.
import { middle, onward, stepOf, words as said, type Kit, type Spot, type Way } from "../lessons/kit";
import { KITS } from "../lessons/shelf";
import { recording } from "./recording";
import { FAILED, FILMED, LATE as LATE_SAVE, PUT_BACK } from "../src/kit/words";
import type { Snag } from "../src/live/desk";
import { TIME, WRAP } from "../src/player/words";
import { LENT, task } from "../src/friend/words";

const id = process.argv.splice(2, 1)[0], kit: Kit = KITS.find((k) => k.id === id) ?? (() => { throw new Error(`say which lesson: ${KITS.map((k) => k.id).join(", ")}`); })();
const { type: _, ...hidden } = { type: 0, ...(await import("./hidden")) }, { HERE, LATE, LOST, Mate, NONE, play, Visitor: Hidden } = hidden; // after the lesson's name is out of the way, because it reads the words that choose the visitors
type Check = import("./hidden").Check<Visitor>;

const { scenes, own, keep, sound } = kit, full = (s: string) => stepOf(id, s);
/** The good way through: always the first one of a screen, until the lesson is done. */
const path: { from: string; way: Way }[] = []; for (let at = "start"; !scenes[at].done; at = path.at(-1)!.way.to) path.push({ from: at, way: onward(scenes[at])[0] });
/** All that the teacher says on a screen. */
const says = (scene: string, p = false) => scenes[scene].say.map((s) => said(s, p)), all = (p = false) => [...says("start", p), ...path.flatMap(({ way }) => says(way.to, p))], theirs = (p = false) => (own ? [own.ask, own.writing, own.done].map((s) => said(s, p)) : []), file = keep ? [keep.saving, keep.saved] : [];

class Visitor extends Hidden {
  readonly path = id;
  readonly help = { tip: (at: Snag, p: boolean) => said(scenes[at.split(":")[1]].tip!, p), rings: Object.entries(scenes).filter(([, s]) => s.tip && s.ways && !s.ways[0].plain).map(([n]) => full(n) as Snag), manual: Object.keys(kit.line).filter((n) => scenes[n]).map((n) => full(n) as Snag) };
  private n = 0;
  /** Only what the teacher says after this sentence counts, because he said the rest before. */
  since?: string;
  /** What they see after a step: the words and buttons are in sight, and so is the place that they need. */
  async at(where: string, ...spots: Spot[]) {
    await this.page.waitForTimeout(this.finger ? 900 : 300); for (const s of spots) await this.sees(s, `${where}: ${s}`);
    if (process.env.SHOTS && process.env.STEPS) await this.page.screenshot({ path: `${process.env.SHOTS}/${id}-${this.page.viewportSize()!.width}x${this.page.viewportSize()!.height}-${String(++this.n).padStart(2, "0")}-${where.replace(/\W+/g, "-")}.png` });
    const s = this.sizes; this.sizes = true; await this.fits(where); this.sizes = s;
  }
  /** Goes one way of the list, as somebody with a mouse or a finger would. */
  async goes({ do: steps }: Way) {
    for (const [what, ...rest] of steps as [string, ...(string | number)[]][]) {
      const n = rest as number[];
      if (what === "click") await this.click([n[0], n[1]]); else if (what === "wait") await this.page.waitForTimeout(1000 * n[0]);
      else if (what === "double") { await this.click([n[0], n[1]]); await this.page.waitForTimeout(90); await this.click([n[0], n[1]]); }
      else if (what === "drag") { const from: Spot = [n[0], n[1]], to: Spot = [n.at(-2)!, n.at(-1)!]; if (this.finger && this.real) await this.swipe(from, to); else await this.drag(from, to); }
      else if (what === "key") await this.page.keyboard.press(String(rest[0]).split("+").map((k) => ({ ctrl: "Control", shift: "Shift", enter: "Enter", tab: "Tab", esc: "Escape" })[k] ?? k).join("+"));
    }
  }
  /** Everything the teacher says here, up to the last sentence. */
  async listensTo(scene: string, first = 0) { for (const s of says(scene, this.finger).slice(first)) await this.hears(s, 45_000, this.since ?? 0); }
  /** From the first screen to the last one. */
  async through() { for (const { from, way } of path) { await this.listensTo(from); if (scenes[from].then) { await this.at(from); continue; } // the teacher goes on
    const pull = way.do.find(([w]) => w === "drag") as number[] | undefined; await this.at(from, ...(pull ? [[pull[1], pull[2]] as Spot] : way.do[0][0] === "click" ? [middle(way.on)] : [])); await this.goes(way); } const end = path.at(-1)!.way.to; await this.listensTo(end); await this.at(end); }
  async fills(text: string) {
    if (own!.kind === "voice") { // with a microphone that beeps, or, on a phone and whenever there is trouble, with a file
      if (this.finger || process.env.TROUBLE) await this.page.locator(".mic input").setInputFiles({ name: "grandma.wav", mimeType: "audio/wav", buffer: await recording() }); else await this.page.getByRole("button", { name: "Record", exact: true }).click();
      return void (await this.page.getByText("Got it.").waitFor({ timeout: 20_000 }));
    }
    if (own!.kind === "sign") { const b = (await this.page.getByLabel(own!.title).boundingBox())!, m = this.page.mouse; for (const stroke of text.split(";")) { for (const [i, p] of stroke.split(" ").entries()) { const [x, y] = p.split(",").map(Number); await m.move(b.x + (x * b.width) / 600, b.y + (y * b.width) / 600); if (!i) await m.down(); } await m.up(); } const drawn = await this.page.locator(".pad polyline").count(); if (drawn !== text.split(";").length) throw new Error(`the pad shows ${drawn} lines`); return; }
    if (own!.kind !== "day") return this.page.getByLabel(own!.title).fill(text); const [day, month] = text.split(" "); await this.page.getByLabel("Month", { exact: true }).selectOption(month); await this.page.getByLabel("Day", { exact: true }).selectOption(day);
  }
  async writes(text = own!.example, more = false) { await this.press(more ? own!.more : own!.button); await this.hears(said(own!.ask, this.finger)); await this.at("their own words"); await this.fills(text); await this.press(own!.put); await this.hears(said(own!.writing, this.finger)); await this.hears(said(own!.done, this.finger)); await this.at("written"); }
  async keeps() {
    await this.press(keep!.button); await this.hears(keep!.saved); await this.at("saved"); const get = this.page.getByText(keep!.get);
    if (!this.finger) { const [down] = await Promise.all([this.page.waitForEvent("download"), get.click()]); if (down.suggestedFilename() !== keep!.file) throw new Error(`the file is called ${down.suggestedFilename()}`); } else if (!(await get.count())) throw new Error("they can't keep it");
  }
  /** Whether the page plays along with the program, or by itself. */
  async rings(by: "program" | "page") { await this.page.waitForFunction((by) => { const s = (window as any).voice; return s?.dataset.plays === by && !s.paused && s.currentTime > 0.3; }, by, { timeout: 15_000 }).catch(() => { throw new Error(`the ${by} plays, and nobody hears it`); }); }
  async ends() { await this.press("Finish"); await this.hears(WRAP); await this.page.locator(".credits").waitFor(); await this.at("credits"); }
}
const everything = (p: boolean) => [...all(p), ...theirs(p), ...file, WRAP], whole = async (v: Visitor) => { await v.through(); if (own) await v.writes(); if (keep) await v.keeps(); await v.ends(); };
/** In the recording. The first answer says where it comes from. */
const recorded = async (v: Visitor) => { for (const [i, { from, way }] of path.entries()) { if (scenes[from].then) continue; if (i) await v.hears(says(from, v.finger).at(-1)!); await v.at(`recording ${from}`); await (way.do[0][0] === "drag" ? v.click(middle(way.on)) : v.goes(way)); await v.hears(says(way.to, v.finger)[0]); } };
const shown = (p: boolean) => path.flatMap(({ way }, i) => says(way.to, p).map((s, k) => (i || k ? s : `${s} ${FILMED}`)));
/** The shortest way to a screen. */
function route(to: string) { const seen = new Set(["start"]); let paths: { from: string; way: Way }[][] = [[]]; for (;;) { const hit = paths.find((x) => (x.at(-1)?.way.to ?? "start") === to); if (hit) return hit; paths = paths.flatMap((x) => { const at = x.at(-1)?.way.to ?? "start"; return onward(scenes[at]).filter((w) => !seen.has(w.to)).map((way) => { seen.add(way.to); return [...x, { from: at, way }]; }); }); if (!paths.length) return; } }
const others = Object.entries(scenes).flatMap(([from, s]) => (s.ways ?? []).slice(1).map((way) => ({ from, way }))).filter(({ from, way }) => route(from) && way.to !== from);

const checks: Check[] = [
  { name: "a mouse", says: everything(false), play: whole },
  ...([[390, 844], [375, 553], [667, 331]] as [number, number][]).map((size): Check => ({ name: `a finger, ${size.join(" x ")}`, phone: true, size, says: everything(true), play: whole })),
  ...others.map(({ from, way }): Check => {
    // From there on always the first way, until the teacher takes it back, or until they are where they have been before.
    const walk = [...route(from)!, { from, way }], been = new Set(["start", ...walk.map((e) => e.from)]), more = (s: string) => said(scenes[s].again ?? scenes[s].say.at(-1)!, false);
    let at = way.to; while (!been.has(at) && scenes[at].ways && !scenes[at].done) { been.add(at); const next = scenes[at].ways![0]; walk.push({ from: at, way: next }); at = next.to; }
    const twice = been.has(at), last = twice ? [more(at)] : [...says(at), ...(scenes[at].back ? [more("start")] : [])], says_ = [...says("start"), ...walk.slice(0, -1).flatMap((e) => says(e.way.to)), ...last];
    return { name: `from ${from} to ${way.to}, at ${middle(way.on)}`, says: says_,
      play: async (v) => { for (const e of walk) { await v.listensTo(e.from); await v.goes(e.way); } if (twice) await v.hears(more(at), 20_000, says(walk.at(-1)!.from).at(-1)!); else await v.listensTo(at); await v.at(at); if (scenes[at].back) await v.hears(more("start"), 30_000, says(at).at(-1)!); } };
  }),
  { name: "a keyboard and nothing else", says: all(), play: async (v) => { for (const { from, way } of path) { await v.listensTo(from); if (scenes[from].then) continue; const b = v.page.getByRole("button", { name: way.help }); await b.focus(); await v.page.keyboard.press("Enter"); } await v.listensTo(path.at(-1)!.way.to); } },
  ...[false, true].map((p): Check => ({ name: `stuck ${p ? "on a phone" : "with a mouse"}`, phone: p, says: [...says("start", p), ...path.flatMap(({ from, way }) => [...(scenes[from].tip ? [said(scenes[from].tip!, p)] : []), ...says(way.to, p)])], play: async (v) => { for (const { from, way } of path) { await v.listensTo(from); if (scenes[from].then) continue; if (scenes[from].tip) { await v.stuck(full(from) as Snag); await v.page.waitForTimeout(600); } await v.goes(way); } await v.listensTo(path.at(-1)!.way.to); } })),
  ...[false, true].map((p): Check => ({ name: `no computer at all${p ? ", on a small phone" : ""}`, phone: p, size: p ? [375, 553] : undefined, lines: ["never"], says: [LATE, ...shown(p)], play: async (v) => { await v.hears(LATE); await recorded(v); await v.hears(says(path.at(-1)!.way.to, p).at(-1)!); } })),
  { name: "lost", says: [...says("start"), PUT_BACK, said(scenes.start.again ?? scenes.start.say.at(-1)!, false), ...path.flatMap(({ way }) => says(way.to))], play: async (v) => { await v.listensTo("start"); await v.click(kit.rest); await v.page.keyboard.press("x"); await v.hears(PUT_BACK, 25_000); await v.hears(said(scenes.start.again ?? scenes.start.say.at(-1)!, false), 30_000, PUT_BACK); for (const { from, way } of path) { if (from !== "start") await v.listensTo(from); if (scenes[from].then) continue; await v.goes(way); } await v.listensTo(path.at(-1)!.way.to); } },
  { name: "a friend shows where", says: all(), play: async (v) => { await v.listensTo("start"); const friend = await Mate.come(v, await v.asks()); await friend.hears(task(full("start"), false)); const spot = middle(path[0].way.on); await friend.moves(spot); await v.meets(spot); for (const { from, way } of path) { if (from !== "start") await v.listensTo(from); if (scenes[from].then) continue; await v.goes(way); await friend.hears(task(full(way.to), false)); } await v.listensTo(path.at(-1)!.way.to); void LENT; } },
  {
    name: "the teacher's voice, from the first second to the credits", voice: "film", says: everything(false),
    play: async (v) => {
      const next = async (words: string) => { await v.hears(words, 60_000); await v.listens(); };
      for (const { from, way } of path) { for (const s of says(from)) await next(s); await v.goes(way); } for (const s of says(path.at(-1)!.way.to)) await next(s);
      if (own) { await v.press(own.button); await next(said(own.ask, false)); await v.fills(own.example); await v.press(own.put); await next(said(own.writing, false)); await next(said(own.done, false)); } if (keep) { await v.press(keep.button); await next(keep.saved); }
      await v.press("Finish"); await next(WRAP); await v.heardAll(["Hold on.", "Your click", keep?.saving ?? "Hold on."]);
    },
  },
];
/** What is written there while the tape plays. */
const tape = (hush: string) => [hush, ...(sound?.says ?? []).map(([, words]) => words || hush)], last = path.at(-1)!.way.to, heard = scenes[last].hear;
if (sound && heard) checks.push(
  ...[false, true].map((p): Check => ({
    name: `they listen${p ? ", on a phone" : ""}`, phone: p, says: [...says("start", p), ...tape(sound.hush), said(scenes.start.say.at(-1)!, p), ...path.flatMap(({ way }) => says(way.to, p)), ...tape("…"), heard.then!, sound.hush, `?${sound.says[0][1]}`, heard.then!],
    play: async (v) => {
      await v.listensTo("start"); await v.click(middle(sound.play)); await v.rings("program"); await v.at("the tape plays"); await v.hears(says("start", p).at(-1)!, 30_000, sound.says.findLast(([, w]) => w)![1]);
      for (const { from, way } of path) { if (from !== "start") await v.listensTo(from); if (!scenes[from].then) await v.goes(way); } await v.listensTo(last);
      await v.press(heard.button); await v.rings("program"); await v.hears(heard.then!, 30_000); await v.press(heard.before!); await v.rings("page"); await v.page.locator(".needle").waitFor(); await v.at("as it was"); await v.press("Stop"); await v.page.waitForTimeout(700); if (await v.page.locator(".needle").count()) throw new Error("it doesn't stop");
    },
  })),
  { name: "their own voice, without a microphone", says: [...all(), own!.ask, own!.writing, own!.done, sound.yours, scenes.yours.hear!.then!], play: async (v) => {
    await v.through(); await v.press(own!.button); await v.page.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error("no")); }); await v.page.getByRole("button", { name: "Record", exact: true }).click(); await v.page.getByText("can’t use a microphone").waitFor(); await v.at("no microphone"); if (!(await v.page.getByRole("button", { name: own!.put }).isDisabled())) throw new Error("they can send nothing");
    await v.page.locator(".mic input").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("no sound") }); await v.page.getByText("isn’t a recording").waitFor(); await v.page.locator(".mic input").setInputFiles({ name: "grandma.wav", mimeType: "audio/wav", buffer: await recording() }); await v.page.getByText("Got it.").waitFor();
    await v.press(own!.put); await v.hears(own!.done); await v.press(scenes.yours.hear!.button); await v.rings("program"); await v.hears(scenes.yours.hear!.then!, 30_000);
  } },
  { name: "no computer, and they listen", lines: ["never"], says: [LATE, ...tape(sound.hush), LATE, ...shown(false), ...tape("…"), heard.then!], play: async (v) => { await v.hears(LATE); await v.click(middle(sound.play)); await v.rings("page"); await v.page.locator(".needle").waitFor(); await v.hears(LATE, 30_000, sound.says.findLast(([, w]) => w)![1]); await recorded(v); await v.hears(says(last).at(-1)!); await v.click(middle(sound.play)); await v.rings("page"); await v.hears(heard.then!, 30_000); } },
);
const straight = async (v: Visitor) => { await v.through(); };
if (process.env.TROUBLE) checks.push(
  ...["far1", "slow4", "thin"].map((line): Check => ({ name: `a bad line, ${line}`, lines: [line], slow: true, says: everything(false), play: whole })),
  { name: "a click that gets lost", lines: ["deaf"], says: all(), play: async (v) => { await v.listensTo("start"); await v.goes(path[0].way); await v.page.waitForTimeout(4000); await v.through(); } },
  { name: "a line that drops", lines: ["drop"], says: [...says("start"), LOST, `?${says("start").at(-1)}`, ...path.flatMap(({ way }) => says(way.to))], play: async (v) => { await v.listensTo("start"); await v.goes(path[0].way); await v.hears(LOST, 20_000); for (const { from, way } of path.slice(1)) { await v.listensTo(from); await v.goes(way); } await v.listensTo(path.at(-1)!.way.to); } },
  { name: "a line that breaks while the program writes", lines: ["keep"], rooms: ["cut", ""], says: [...all(), ...theirs()], play: async (v) => { await v.through(); await v.writes(); } },
  { name: "a program that never answers", rooms: ["cut"], says: [...all(), ...theirs().slice(0, 2), FAILED], play: async (v) => { await v.through(); await v.press(own!.button); await v.fills(own!.kind === "day" ? "29 February" : own!.kind ? own!.example : "x"); await v.press(own!.put); await v.hears(FAILED, 40_000); } },
  { name: "nothing but wrong computers", lines: ["wrong"], says: [LATE, ...shown(false)], play: async (v) => { await v.hears(LATE); await recorded(v); await v.hears(says(path.at(-1)!.way.to).at(-1)!); } },
  { name: "a computer that comes late", lines: ["late"], says: [LATE, ...shown(false).slice(0, -1), `?${shown(false).at(-1)}`, HERE, ...all()] /* it may come in the middle of the last words */, play: async (v) => { await v.hears(LATE); await recorded(v); await v.hears(HERE, 60_000); await v.press("Your computer is ready"); v.since = HERE; await v.through(); } },
  { name: "a wrong computer, then a right one", lines: ["wrong", ""], says: all(), play: straight },
  { name: "time runs out before they keep it", says: [...all(), ...theirs(), LATE_SAVE, keep!.saved, TIME], play: async (v) => { await v.through(); await v.writes(); await v.hurry(12); await v.hears(keep!.saved, 15_000); await v.hears(TIME, 30_000); if (!(await v.page.getByText(keep!.get).count())) throw new Error("their file is gone"); } },
  { name: "Skip in the middle of the film", watch: true, says: all(), play: straight },
);
await play(checks, (page, finger, real) => new Visitor(page, finger, real), [NONE, HERE]);
process.exit();
