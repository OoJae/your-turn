// Hidden browsers with pretend visitors in them, for the checks of every lesson (dev/browser.ts, dev/browser-list.ts, dev/browser-poster.ts).
// LOG=1 also prints what the page logs. SHOTS=<folder> keeps a picture of every place where a visitor is stuck.
// They need the page (`bun run dev`, or the finished one: `bun dev/online.ts try`), the pretend computer (`bun run pretend`) and PRETEND_SCREEN set on Convex.
// ALONE=1: the page was built without Convex (VITE_CONVEX_URL= bunx vite build), and dev/server.ts stands in for it. It needs no line, but whoever needs Convex itself stays at home. With REAL=1 the computers are real there too.
// PAGE and DESK=<port of a second pretend computer>, so that two runs don't get into each other's way.
// SAFARI=<path to a WebKit> also tries Safari's engine. Never test in a window you can see: one move of your own mouse over it ends the hold.
import { chromium, webkit, type Browser, type Page } from "playwright-core";
import type { Spot } from "../lessons/old-photo";
import type { Snag } from "../src/live/desk";
import { HERE, onItsWay } from "../src/player/words";
import "./pretending";

export const PAGE = process.env.PAGE ?? "http://localhost:5183/", phone = { width: 390, height: 844 }, laptop = { width: 1280, height: 860 };
const AT_ONCE = 4;
export const LATE = "Your computer is taking too long.", LOST = "The connection dropped.", SLOW = onItsWay(false), NONE = "No computer would start this time."; export { HERE };

const silent = Bun.listen({ hostname: "127.0.0.1", port: 0, socket: { data() {} } }).port; // takes every call and never says a word


/** Runs in the page before anything else. `lines` says what each new connection to a computer meets (see pretend.ts); the last one repeats. `rooms` says the same of its darkroom.
 *  `convex`: what is wrong with the first connection to Convex. It "hangs", or it goes silent for good at the message that has these words in it, ours or theirs.
 *  `film`: how its download stops after 1 MB. It "breaks", or it goes "silent" at a host that can only send whole files.
 *  `odd`: what is odd about the browser. "video": its video decoder never answers. "blind": it lets a page read only noise from its pictures. */
export function prepare({ lines, rooms, convex, film, odd, queue, spent, silent, desk }: { lines: string[]; rooms: string[]; convex?: string; film?: string; odd?: string; queue?: boolean; spent?: boolean; silent: number; desk?: string }) {
  const page = window as any, get = fetch; let first = true;
  if (odd === "video") page.VideoDecoder = class { static async isConfigSupported() { return { supported: true }; } configure() {} decode() {} flush() { return new Promise(() => {}); } };
  if (odd === "blind") CanvasRenderingContext2D.prototype.getImageData = (_x: number, _y: number, w: number, h: number) => new ImageData(new Uint8ClampedArray(w * h * 4).map(() => Math.random() * 256), w, h);
  if (film) page.fetch = async (url: string, init?: RequestInit) => {
    if (!String(url).endsWith(".bin")) return get(url, init);
    const r = await get(url, film === "silent" ? { signal: init?.signal } : init), reader = r.body!.getReader(); let n = 0;
    if (!first) { reader.releaseLock(); return r; }
    first = false;
    return new Response(new ReadableStream({ async pull(to) {
      if (n > 1e6) { if (film === "silent") await new Promise((_, no) => init?.signal?.addEventListener("abort", no)); throw new TypeError("network error"); }
      const { value } = await reader.read(); n += value!.length; to.enqueue(value);
    } }));
  };
  const Real = WebSocket, nobody = "ws://127.0.0.1:5999/", me = page.me = crypto.randomUUID();
  let n = 0, visits = 0;
  const now = Date.now; page.later = 0; Date.now = () => now() + page.later; // so that a check can let time run out
  // Until `page.line` the page is told that its turn still waits in line (or, if `spent`, that the day's money is gone), and until `page.mute` none of its signs of life arrive. `page.asks` counts how often it asked for a computer.
  page.line = queue || spent ? 300_000 : 0; page.mute = page.asks = 0; const inTime = (name: "line" | "mute") => performance.now() < page[name];
  page.WebSocket = Object.assign(function (url: string, protocols?: string[]) {
    if (desk) url = String(url).replace(":5184/", `:${desk}/`);
    if (String(url).includes("convex.cloud") && convex) {
      const word = convex; convex = undefined;
      if (word === "hangs") return new Real(`ws://127.0.0.1:${silent}/`);
      const ws = new Real(url, protocols), send = ws.send.bind(ws); let gone = false;
      ws.addEventListener("message", (e) => { gone ||= String(e.data).includes(word); if (gone) e.stopImmediatePropagation(); });
      ws.send = (data) => { gone ||= String(data).includes(word); if (!gone) send(data); };
      return ws;
    }
    if (String(url).includes("convex.cloud")) {
      const ws = new Real(url, protocols), send = ws.send.bind(ws); let waits = false;
      ws.addEventListener("message", (e) => {
        if (!inTime("line") || !/"state":"asked"/.test(String(e.data))) return;
        e.stopImmediatePropagation(); ws.dispatchEvent(new MessageEvent("message", { data: String(e.data).replace(/"state":"asked"/g, spent ? '"state":"over","why":"spent"' : '"state":"line"') }));
        if (!waits) { waits = true; setTimeout(() => ws.close(), page.line - performance.now()); } // Convex's client comes back, and is told how it really is
      });
      ws.send = (data) => { if (String(data).includes("admission:ask")) page.asks++; if (!(inTime("mute") && String(data).includes("inside:still"))) send(data); };
      return ws;
    }
    if (/\/photo\?(me=\d+&)?kind=/.test(String(url))) return new Real(`${url}${rooms[Math.min(visits++, rooms.length - 1)]}&me=${me}`);
    if (!/\/screen\?(me=\d+&)?kind=/.test(String(url))) return new Real(url, protocols);
    const kind = lines[Math.min(n, lines.length - 1)];
    if (kind === "never" || (kind === "late" && performance.now() < 24_000)) return new Real(nobody);
    page.calls = ++n; // to computers that answered
    const ws = page.computer = new Real(`${url}${kind === "late" || kind === "cut" ? "" : kind === "drop" || kind === "keep" ? `${kind}-${me}` : kind}&me=${me}${location.pathname.length > 1 ? `&lesson=${location.pathname.slice(1).replace(".html", "")}` : ""}`);
    if (kind === "cut") ws.addEventListener("open", () => setTimeout(() => ws.close(), 1500)); // long before the visitor's turn
    return ws;
  }, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3, prototype: Real.prototype });
  // Every sentence that the teacher's voice begins, and when it is through with it.
  page.spoken = []; const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { const { says } = this.dataset; page.voice = this; const last = page.spoken.at(-1); if (says && last?.says !== says) { if (last && !last.to) last.cut = true; const s: { says: string; to?: number; cut?: boolean } = { says }; page.spoken.push(s); this.addEventListener("ended", () => { s.to = performance.now(); }, { once: true }); } return play.call(this); };
  page.words = []; page.when = []; page.counts = []; page.heads = []; // everything the teacher says, noted the moment it is there, every number of the countdown, and what stands at the top
  new MutationObserver(() => {
    const w = document.querySelector<HTMLElement>(".say")?.innerText.replace(/\s+/g, " ").trim(), count = document.querySelector(".leader b")?.textContent;
    if (w && page.words.at(-1) !== w) { page.words.push(w); page.when.push(performance.now()); } if (count) page.counts.push(Number(count));
    const head = document.querySelector(".line")?.textContent; if (head && page.heads.at(-1) !== head) page.heads.push(head);
  }).observe(document, { childList: true, subtree: true, characterData: true });
}

export class Visitor {
  /** The page of the lesson. */
  readonly path: string = "";
  /** The teacher's other words for the step where somebody is stuck, which of these steps get a ring, and which a line of the manual. */
  readonly help = { tip: (_at: Snag, _finger: boolean) => "", rings: [] as Snag[], manual: [] as Snag[] };
  constructor(readonly page: Page, readonly finger: boolean, protected real: boolean) {}
  async arrive() {
    await this.page.goto(PAGE + this.path); await this.press("Skip to my turn"); await this.page.getByRole("button", { name: "Skip to my turn" }).waitFor({ state: "hidden", timeout: 15_000 });
    const odd = await this.page.evaluate(() => (window as any).counts.filter((n: number) => n < 1 || n > 4)); if (odd.length) throw new Error(`the countdown shows ${odd}`);
  }
  /** A button that must not be there now. */
  async lacks(name: string) { if (await this.page.getByRole("button", { name }).count()) throw new Error(`there is a button "${name}"`); }
  /** Tells the page something from now on, for so many ms (see `prepare`). */
  pretend(what: "line" | "mute", ms: number) { return this.page.evaluate(([what, ms]) => { (window as any)[what] = performance.now() + ms; }, [what, ms] as const); }
  /** Moves the page's clock forward, until so many seconds of the turn are left. */
  hurry(seconds: number) { return this.page.evaluate((seconds) => { const [m, s] = document.querySelector(".line")!.textContent!.match(/(\d+):(\d+)/)!.slice(1).map(Number); (window as any).later += (m * 60 + s - seconds) * 1000; }, seconds); }
  async press(name: string) { const b = this.page.getByRole("button", { name }); await (this.finger ? b.tap() : b.click()); }
  async place([x, y]: Spot): Promise<Spot> { const r = (await this.page.locator(".screen").boundingBox())!; return [r.x + (x / 1280) * r.width, r.y + (y / 720) * r.height]; }
  /** On a phone the picture slides to where the next step is. Nobody taps before it stands still. */
  private async still() { for (let i = 0, was = ""; i < 20; i++) { const now = `${await this.place([0, 0])}`; if (now === was) return; was = now; await this.page.waitForTimeout(80); } }
  async click(spot: Spot) { if (this.finger) await this.still(); const at = await this.place(spot); await (this.finger ? this.page.touchscreen.tap(...at) : this.page.mouse.click(...at)); }
  async drag(from: Spot, to: Spot) { const m = this.page.mouse; await m.move(...(await this.place(from))); await m.down();
    if (process.env.REAL) for (let i = 1; i < 8; i++) { await m.move(...(await this.place([from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8]))); await this.page.waitForTimeout(40); } // as fast as a quick hand. A real desktop misses a drag that is over in a few ms.
    await m.move(...(await this.place(to)), { steps: 8 }); await m.up();
  }
  /** The same with a finger, which holds still for a moment before it lets go. */
  async swipe(from: Spot, to: Spot) {
    const line = await this.page.context().newCDPSession(this.page), [a, b] = await this.place(from), [c, d] = await this.place(to), touch = (type: "touchStart" | "touchMove" | "touchEnd", k = 0) => line.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: a + (c - a) * k, y: b + (d - b) * k }] });
    await touch("touchStart"); for (let i = 1; i <= 3; i++) await touch("touchMove", i / 3); await this.page.waitForTimeout(150); await touch("touchEnd"); // a finger that takes a second to get going means a long press
  }
  /** Fails if this place on the computer's screen is out of sight. */
  async sees(spot: Spot, what: string) { const [x, y] = await this.place(spot), g = (await this.page.locator(".gate").boundingBox())!; if (x < g.x + 4 || y < g.y + 4 || x > g.x + g.width - 4 || y > g.y + g.height - 4) throw new Error(`${what} is out of sight`); }
  /** What the teacher said since the visitor's turn began, or since the recording took over. */
  async said(): Promise<string[]> { const all: string[] = await this.page.evaluate(() => (window as any).words); return all.slice(Math.max(0, all.findIndex((w) => /^(Your turn|Your computer is taking|Your browser hides|Every computer is busy|Today’s free)/.test(w)))); }
  /** Waits until the teacher says it. `again`: how often it was said before, or the sentence it has to follow. */
  async hears(start: string, ms = 45_000, again: number | string = 0) {
    for (const end = Date.now() + ms; ; await this.page.waitForTimeout(100)) {
      const all = await this.said(), last = typeof again === "string" ? all.findLastIndex((w) => w.startsWith(again)) : 0;
      if (last >= 0 && all.slice(last).filter((w) => w.startsWith(start)).length > (typeof again === "string" ? 0 : again)) return;
      if (Date.now() > end) throw new Error(`never heard "${start}", but${all.length > 6 ? " at last" : ""}: ${all.slice(-6).join(" / ") || "nothing"}`);
    }
  }
  /** Waits until the voice has finished the sentence that stands there now. The small print after it, such as a photo's size, is not spoken. */
  async listens() {
    await this.page.waitForFunction(() => { const s = (window as any).spoken.at(-1); return s?.to && (window as any).words.at(-1).startsWith(s.says); }, undefined, { timeout: 20_000 })
      .catch(async () => { throw new Error(`the voice never finished "${(await this.said()).at(-1)}"`); });
  }
  /** Fails if the voice left out a sentence that stood there for more than a second, or cut one short although this visitor always listens. `news`: how those begin that may be cut short. */
  async heardAll(news: string[]) {
    const left = await this.page.evaluate(() => {
      const { words, when, spoken } = window as any, all: { w: string; at: number }[] = []; let n = 0;
      words.forEach((w: string, i: number) => { if (!all.length || !w.startsWith(all.at(-1)!.w)) all.push({ w, at: when[i] }); });
      return all.filter(({ w, at }, i) => { const k = spoken.slice(n).findIndex((s: { says: string }) => w.startsWith(s.says)); if (k >= 0) n += k + 1; return k < 0 && (all[i + 1]?.at ?? performance.now()) - at > 1200; }).map(({ w }) => w);
    });
    if (left.length) throw new Error(`the voice left out: ${left.join(" / ")}`);
    const cut = await this.page.evaluate((news) => (window as any).spoken.filter((s: { says: string; cut?: boolean }) => s.cut && !news.some((n) => s.says.startsWith(n))).map((s: { says: string }) => s.says), news);
    if (cut.length) throw new Error(`the voice was cut short: ${cut.join(" / ")}`);
  }
  /** How often the page has reached a computer. */
  calls(): Promise<number> { return this.page.evaluate(() => (window as any).calls ?? 0); }
  /** Moves the mouse about, so something always changes on the computer. */
  async roam(ms: number) { for (let i = 0, end = Date.now() + ms; Date.now() < end; i++) { await this.page.mouse.move(...(await this.place([200 + ((i * 37) % 420), 200 + ((i * 23) % 300)]))); await this.page.waitForTimeout(25); } }
  /** Waits until the button for help comes, presses it, and hears the step once more in other words. The ring is there, and everything still fits. */
  async stuck(at: Snag, others = "") {
    await this.lacks("I’m stuck"); await this.press("I’m stuck"); await this.hears(this.help.tip(at, this.finger)); await this.lacks("I’m stuck"); if (!this.finger || !(await this.page.locator(".mate").count())) await this.page.locator(".noted").waitFor({ timeout: 8000 }).catch(() => { throw new Error(`nobody noted "${at}"`); }); await this.page.waitForTimeout(700);
    if ((await this.page.locator(".ring").count()) !== Number(this.help.rings.includes(at))) throw new Error(`the ring for "${at}" is wrong`);
    const { width, height } = this.page.viewportSize()!, room = width > 960 || (width <= 640 && height > 700), manual = await this.page.locator(".manual a:visible").count(); if (manual !== Number(room && this.help.manual.includes(at))) throw new Error(`the manual's line for "${at}" is ${manual ? "there" : "missing"}`);
    if (process.env.SHOTS) await this.page.screenshot({ path: `${process.env.SHOTS}/${this.finger ? "phone" : "mouse"}-${this.page.viewportSize()!.width}-${at}${others}.png` });
    const sizes = this.sizes; this.sizes = true; await this.fits(`stuck at ${at}`); this.sizes = sizes;
  }
  /** Asks a friend in, and takes the link: from the card, or from what the phone would send. */
  async asks() {
    if (this.finger) await this.page.evaluate(() => { Object.defineProperty(navigator, "share", { configurable: true, value: async (d: ShareData) => { (window as any).shared = d.url; } }); });
    await this.press("Ask a friend"); await this.fits("a link for a friend"); await this.with("Waiting for your friend");
    return this.finger ? this.page.evaluate(() => (window as any).shared as string) : this.page.locator(".invite input").inputValue();
  }
  /** Waits until this stands above the picture. */
  async with(words: string, ms = 15_000) { await this.page.locator(".with", { hasText: words }).waitFor({ timeout: ms }).catch(async () => { throw new Error(`"${words}" never stood above the picture, but "${await this.page.locator(".with").allInnerTexts()}"`); }); }
  /** Waits until their friend's hand has come to this place. */
  async meets([x, y]: Spot) {
    for (const end = Date.now() + 8000; ; await this.page.waitForTimeout(50)) {
      const at = await this.page.locator(".mate").evaluate((e: HTMLElement) => [parseFloat(e.style.left) * 12.8, parseFloat(e.style.top) * 7.2]).catch(() => [NaN, NaN]);
      if (Math.hypot(at[0] - x, at[1] - y) < 6) return;
      if (Date.now() > end) throw new Error(`the friend's hand never came to ${[x, y]}, but to ${at.map(Math.round)}`);
    }
  }
  sizes?: true;
  /** In the checks of small windows: the words and every button are in sight. */
  async fits(where: string) {
    if (!this.sizes) return;
    await this.page.waitForTimeout(400);
    const out = await this.page.evaluate(() => [...document.querySelectorAll(".gate, .say p, .manual, .noted, .with, .invite p, .invite input, .row14 input, .row14 + p, .word input, .word + p, .mine-poster img, .poll > *, nav button:not(.helper), nav a")].flatMap((e) => { const r = e.getBoundingClientRect(); if (e.matches("button") && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) return `${e.textContent}: cut off`; return r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 ? [] : `${e.className || e.textContent}: ${Math.round(r.top)} to ${Math.round(r.bottom)} of ${innerHeight}`; }));
    if (out.length) throw new Error(`out of sight at "${where}": ${out.join(", ")}`);
  }
}
/** Somebody who opened a link, in a browser of their own. */
export class Mate {
  private constructor(readonly page: Page, private finger: boolean) {}
  static async come(v: Visitor, link: string, finger = false, size = finger ? phone : laptop) {
    const context = await v.page.context().browser()!.newContext({ viewport: size, ...(finger ? { hasTouch: true, isMobile: true, deviceScaleFactor: 3 } : {}) });
    await context.addInitScript(({ me, desk }) => { const Real = WebSocket; (window as any).WebSocket = Object.assign(function (url: string, protocols?: string[]) { if (desk) url = String(url).replace(":5184/", `:${desk}/`); return new Real(String(url).includes("/screen?kind=") ? `${url}&me=${me}&watch=1` : url, protocols); }, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3, prototype: Real.prototype }); }, { me: await v.page.evaluate(() => (window as any).me as string), desk: process.env.DESK });
    const page = await context.newPage(); page.setDefaultTimeout(20_000); page.on("pageerror", (e) => { process.exitCode = 1; console.log(`FAIL  on a friend's page: ${e.message}`); }); if (process.env.LOG) page.on("console", (m) => console.log(`      friend: ${m.text().slice(0, 200)}`));
    v.page.once("close", () => void context.close()); await page.goto(link); return new Mate(page, finger);
  }
  async hears(words: string, ms = 20_000) { await this.page.locator(".say p", { hasText: words }).waitFor({ timeout: ms }).catch(async () => { throw new Error(`the friend never read "${words}", but "${await this.page.locator(".say p").innerText()}"`); }); await this.fits(words); }
  place(spot: Spot) { return new Visitor(this.page, this.finger, true).place(spot); }
  async moves(to: Spot) { await this.page.mouse.move(...(await this.place(to)), { steps: 12 }); }
  async click(spot: Spot) { const at = await this.place(spot); if (this.finger) await this.page.touchscreen.tap(...at); else { await this.page.mouse.move(...at, { steps: 5 }); await this.page.mouse.down(); await this.page.waitForTimeout(60); await this.page.mouse.up(); } }
  async drag(from: Spot, to: Spot) { const m = this.page.mouse; await m.move(...(await this.place(from))); await m.down(); for (let i = 1; i <= 10; i++) { await m.move(...(await this.place([from[0] + ((to[0] - from[0]) * i) / 10, from[1] + ((to[1] - from[1]) * i) / 10]))); await this.page.waitForTimeout(50); } await m.up(); }
  async says(words: string) { await this.page.locator("form input").fill(words); await this.page.locator("form input").press("Enter"); }
  async leaves() { await this.page.goto("about:blank"); }
  async fits(where: string) {
    const out = await this.page.evaluate(() => [...document.querySelectorAll(".gate, .say p, nav form, nav a, .noted")].flatMap((e) => { const r = e.getBoundingClientRect(); return r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 ? [] : `${e.className || e.textContent}: ${Math.round(r.top)} to ${Math.round(r.bottom)} of ${innerHeight}`; }));
    if (out.length) throw new Error(`on the friend's page, out of sight at "${where}": ${out.join(", ")}`);
  }
  shot(name: string) { return process.env.SHOTS ? this.page.screenshot({ path: `${process.env.SHOTS}/friend-${name}.png` }) : undefined; }
}

/** One visitor. `says`: how the teacher's words begin, in order. A "?" in front: only a slow Mac hears it. `dots`: how many of their own are on the wall. `slow`: "it's on its way" may come at any time. `house`: only Convex can do this. `after`: a last look at the page. */
export type Check<V extends Visitor = Visitor> = { name: string; lines?: string[]; rooms?: string[]; convex?: string; film?: string; odd?: string; phone?: boolean; sideways?: boolean; size?: [number, number]; safari?: boolean; late?: boolean; watch?: boolean; house?: boolean; queue?: boolean; spent?: boolean; slow?: boolean; voice?: "film" | "turn"; play: (v: V) => Promise<unknown>; after?: (v: V) => Promise<unknown>; says: string[]; dots?: number };

/** Lets them all in, four at a time, and says who got through. `maybe`: words that a slow visitor hears and a quick one doesn't. */
export async function play<V extends Visitor>(checks: Check<V>[], make: (page: Page, finger: boolean, real: boolean) => V, maybe: string[]) {
  if (process.env.REAL && !process.argv[2]) { console.error("Say which visitors get a real computer."); process.exit(1); }
  const voiced = await Bun.file(`${import.meta.dir}/../src/voice/teacher.json`).exists(); // see dev/voice.ts
  const wanted = checks.filter((c) => new RegExp(process.argv[2] ?? "").test(c.name) && (!c.safari || process.env.SAFARI) && (!c.voice || voiced) && !(process.env.ALONE && (c.house || c.watch || c.convex || c.queue || c.spent || c.dots !== undefined || /^stuck|friend/.test(c.name))));
  const engines = new Map<string, Promise<Browser>>(), engine = (safari = false) => engines.get(`${safari}`) ?? engines.set(`${safari}`, safari ? webkit.launch({ executablePath: process.env.SAFARI }) : chromium.launch({ channel: "chrome", args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] /* a microphone that beeps, and nobody has to allow it */ })).get(`${safari}`)!;
  const run = async (c: Check<V>) => {
    const from = Date.now(), context = await (await engine(c.safari)).newContext({ viewport: c.size ? { width: c.size[0], height: c.size[1] } : c.sideways ? { width: phone.height, height: phone.width } : c.phone ? phone : laptop, ...(c.phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 3 } : {}) }), errors: string[] = [];
    let page: Page | undefined;
    try {
      await context.addInitScript(prepare, { lines: c.lines ?? [""], rooms: c.rooms ?? [""], convex: c.convex, film: c.film, odd: c.odd, queue: c.queue, spent: c.spent, silent, desk: process.env.DESK });
      page = await context.newPage(); const v = make(page, !!c.phone, !c.safari); if (c.size) v.sizes = true;
      if (process.env.LOG) page.on("console", (m) => console.log(`      ${((Date.now() - from) / 1000).toFixed(1)} ${c.name}: ${m.text().slice(0, 200)}`));
      page.on("pageerror", (e) => errors.push(e.message)); page.setDefaultTimeout(45_000);
      if (c.watch) { await page.goto(PAGE + v.path); await page.waitForFunction(() => (window as any).asks > 0, undefined, { timeout: 90_000 }); await v.press("Skip to my turn"); } // the film, until the page asks for a computer
      else if (c.voice === "film") {
        await page.goto(PAGE + v.path); await v.press("Sound: hear the teacher"); await v.listens(); await page.waitForFunction(() => (window as any).spoken.length > 1); await page.waitForTimeout(700); await v.press("Pause");
        const still = () => page!.evaluate(() => { const { paused, currentTime } = (window as any).voice; return [paused, currentTime]; }), one = await still(); await page.waitForTimeout(800); const two = await still(); if (!two[0] || one[1] !== two[1]) throw new Error("the voice goes on although the film is paused");
        await v.press("Play"); await page.waitForFunction(() => (window as any).words.some((w: string) => w.startsWith("Your turn")), undefined, { timeout: 100_000 });
      } else await v.arrive();
      const late = c.late || !!process.env.REAL; // Daytona is out of room now and then
      if (late) { await page.waitForFunction(() => (window as any).words.some((w: string) => /^Your (turn|computer is taking)/.test(w))); if ((await v.said())[0].startsWith(LATE)) await page.getByRole("button", { name: "Your computer is ready" }).click({ timeout: process.env.REAL ? 45_000 : 15_000 }); }
      if (c.says[0] !== LATE) { await v.hears(c.says[0]); await page.waitForTimeout(500); }
      await c.play(v);
      const own = c.name.startsWith("own photo") || !!process.env.REAL || !!c.slow, heard = (await v.said()).filter((w) => !own || ![SLOW, onItsWay(true)].includes(w)); // a busy Mac makes the pretend GIMP slow, and real computers are far away
      const said = heard.filter((w, i, all) => !w.startsWith("Hold on.") && !([...maybe, NONE].some((o) => w.startsWith(o)) && !c.says.some((s) => w.startsWith(s))) && !all[i + 1]?.startsWith(w) && !(late && [LATE, HERE].some((l) => w.startsWith(l))) && !(w.startsWith(SLOW) && all.slice(0, i).some((o) => o.startsWith(LOST)))); // words that grow longer count once, and after a break any line may be slow
      const says: string[] = []; for (const w of c.says) if (w[0] !== "?") says.push(w); else if (said[says.length]?.startsWith(w.slice(1))) says.push(w.slice(1)); // "?": only a slow Mac hears it
      const odd = [...Array(Math.max(said.length, says.length)).keys()].find((i) => !says[i] || !said[i]?.startsWith(says[i])); // where it first differs
      if (odd !== undefined) throw new Error(`\n   expected: … ${says.slice(Math.max(0, odd - 1), odd + 3).join(" / ")}\n   heard:    … ${said.slice(Math.max(0, odd - 1), odd + 3).join(" / ")}`);
      await c.after?.(v);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (wide > 0) throw new Error(`the page is ${wide} dots wider than the screen`);
      if (errors.length) throw new Error(errors.join(" | "));
      console.log(`PASS  ${c.name} (${Math.round((Date.now() - from) / 1000)} s)`);
    } catch (e) {
      const picture = `${process.env.TMPDIR ?? "/tmp/"}your-turn-${c.name.replace(/\W+/g, "-")}.png`; await page?.screenshot({ path: picture }).catch(() => {});
      process.exitCode = 1; console.log(`FAIL  ${c.name}: ${(e as Error).message.split("\nCall log")[0].slice(0, 900)}\n   ${picture}`);
    } finally { await context.close(); }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let c; (c = wanted.shift()); ) await run(c); }));
  for (const b of engines.values()) await (await b).close();
}
