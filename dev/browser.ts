// Plays the lesson in hidden browsers on the free pretend computer: with a mouse, with a finger, on bad lines and with every kind of trouble.
// Usage: bun run browser            everything, in three to four minutes
//        bun run browser finger     only the checks with this word in their name. "far|Convex" takes two words
//        REAL=1 bun run browser "^a mouse"     the same visitors on real computers, for about a cent each. PRETEND_SCREEN must be gone from Convex
// LOG=1 also prints what the page logs. SHOTS=<folder> keeps a picture of every place where a visitor is stuck.
// Needs the page (`bun run dev`, or the finished one: `bun dev/online.ts try`), the pretend computer (`bun run pretend`) and PRETEND_SCREEN set on Convex.
// SAFARI=<path to a WebKit> also tries Safari's engine. Never test in a window you can see: one move of your own mouse over it ends the hold.
import { chromium, webkit, type Browser, type Page } from "playwright-core";
import { JACKET, LEVELS, OK, ownSay, SAIL, SAY, SKIPPED, UNDONE, type Spot } from "../lessons/old-photo";
import { DONE, HIDDEN, onItsWay, opening, reply, type Snag, tip } from "../src/player/coach";
import { RETURNING } from "../src/player/rewind";
import { OWN } from "../src/own/words";
import { LENT, OVER, TAKEN, task } from "../src/friend/words";
import "./pretending";

const PAGE = process.env.PAGE ?? "http://localhost:5183/", AT_ONCE = 4, SEA: Spot = [90, 560], phone = { width: 390, height: 844 }, laptop = { width: 1280, height: 860 }; // SEA: blue all around, so the photo clearly comes out too warm
const PHOTO = `${import.meta.dir}/../public/film/photo.jpg`, LARGE = `${process.env.TMPDIR ?? "/tmp/"}your-turn-large-${process.pid}.jpg`; // 960 and 2000 dots wide
await Bun.$`sips -Z 2000 ${PHOTO} --out ${LARGE}`.quiet();

const silent = Bun.listen({ hostname: "127.0.0.1", port: 0, socket: { data() {} } }).port; // takes every call and never says a word

/** Runs in the page before anything else. `lines` says what each new connection to a computer meets (see pretend.ts); the last one repeats. `rooms` says the same of its darkroom.
 *  `convex`: what is wrong with the first connection to Convex. It "hangs", or it goes silent for good at the message that has these words in it, ours or theirs.
 *  `film`: how its download stops after 1 MB. It "breaks", or it goes "silent" at a host that can only send whole files.
 *  `odd`: what is odd about the browser. "video": its video decoder never answers. "blind": it lets a page read only noise from its pictures. */
function prepare({ lines, rooms, convex, film, odd, queue, spent, silent }: { lines: string[]; rooms: string[]; convex?: string; film?: string; odd?: string; queue?: boolean; spent?: boolean; silent: number }) {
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
    if (String(url).includes("/photo?kind=")) return new Real(`${url}${rooms[Math.min(visits++, rooms.length - 1)]}&me=${me}`);
    if (!String(url).includes("/screen?kind=")) return new Real(url, protocols);
    const kind = lines[Math.min(n, lines.length - 1)];
    if (kind === "never" || (kind === "late" && performance.now() < 24_000)) return new Real(nobody);
    page.calls = ++n; // to computers that answered
    const ws = page.computer = new Real(`${url}${kind === "late" || kind === "cut" ? "" : kind === "drop" || kind === "keep" ? `${kind}-${me}` : kind}&me=${me}`);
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

class Visitor {
  constructor(readonly page: Page, private finger: boolean, private real: boolean) {}
  async arrive() {
    await this.page.goto(PAGE); await this.press("Skip to my turn"); await this.page.getByRole("button", { name: "Skip to my turn" }).waitFor({ state: "hidden", timeout: 15_000 });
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
  async click(spot: Spot) { const at = await this.place(spot); await (this.finger ? this.page.touchscreen.tap(...at) : this.page.mouse.click(...at)); }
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
  /** Fails if the voice left out a sentence that stood there for more than a second, or cut one short although this visitor always listens. */
  async heardAll() {
    const left = await this.page.evaluate(() => {
      const { words, when, spoken } = window as any, all: { w: string; at: number }[] = []; let n = 0;
      words.forEach((w: string, i: number) => { if (!all.length || !w.startsWith(all.at(-1)!.w)) all.push({ w, at: when[i] }); });
      return all.filter(({ w, at }, i) => { const k = spoken.slice(n).findIndex((s: { says: string }) => w.startsWith(s.says)); if (k >= 0) n += k + 1; return k < 0 && (all[i + 1]?.at ?? performance.now()) - at > 1200; }).map(({ w }) => w);
    });
    if (left.length) throw new Error(`the voice left out: ${left.join(" / ")}`);
    const news = ["Hold on.", "Your click is on its way.", "Your tap is on its way.", UNDONE.at(-1)!, OWN.yours(false), OWN.saving]; // the computer is there, the answer is there, this visitor lets go of the button or clicks at once, and the photo is ready
    const cut = await this.page.evaluate((news) => (window as any).spoken.filter((s: { says: string; cut?: boolean }) => s.cut && !news.some((n) => s.says.startsWith(n))).map((s: { says: string }) => s.says), news);
    if (cut.length) throw new Error(`the voice was cut short: ${cut.join(" / ")}`);
  }
  /** How often the page has reached a computer. */
  calls(): Promise<number> { return this.page.evaluate(() => (window as any).calls ?? 0); }
  /** Moves the mouse about, so something always changes on the computer. */
  async roam(ms: number) { for (let i = 0, end = Date.now() + ms; Date.now() < end; i++) { await this.page.mouse.move(...(await this.place([200 + ((i * 37) % 420), 200 + ((i * 23) % 300)]))); await this.page.waitForTimeout(25); } }
  /** Holds the button until everything is undone, and lets go. A finger wanders a little while it holds. */
  async hold(again = 0) {
    const b = (await this.page.getByRole("button", { name: "Hold to undo" }).boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2;
    if (this.finger && this.real) {
      const line = await this.page.context().newCDPSession(this.page), touch = (type: "touchStart" | "touchMove" | "touchEnd", dx = 0, dy = 0) => line.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: x + dx, y: y + dy }] });
      await touch("touchStart"); for (let i = 1; i < 8; i++) { await this.page.waitForTimeout(80); await touch("touchMove", i, i * 4); }
      await this.hears(UNDONE.at(-1)!, 45_000, again); await touch("touchEnd");
    } else { await this.page.mouse.move(x, y); await this.page.mouse.down(); await this.hears(UNDONE.at(-1)!, 45_000, again); await this.page.mouse.up(); }
    await this.hears(END, 45_000, again);
  }
  /** The whole lesson, the shortest way. */
  async lesson() { await this.lacks("Start again"); await this.click(SAIL); await this.hears(DONE); await this.fits("clicked"); await this.lacks("Start again"); if (this.finger) await this.hears(TAP); await this.page.waitForTimeout(this.finger ? 900 : 500); await this.click(OK); await this.hears(KEPT); await this.fits("kept"); await this.page.waitForTimeout(700); await this.hold(); await this.fits("end"); }
  async take(file = PHOTO) { await this.page.locator("input[type=file]").setInputFiles(file); }
  /** The lesson's photo as another one: faded to yellow, black and white, or cut to an upright one. */
  async other(kind: "yellow" | "grey" | "upright") {
    const data = await this.page.evaluate(async ([kind, file]) => {
      const image = new Image(); image.src = `data:image/jpeg;base64,${file}`; await image.decode(); const [w, h] = kind === "upright" ? [900, image.height] : [image.width, image.height], c = document.createElement("canvas"), pen = c.getContext("2d")!; c.width = w; c.height = h; pen.drawImage(image, 0, 0);
      const p = pen.getImageData(0, 0, w, h), d = p.data; if (kind !== "upright") for (let i = 0; i < d.length; i += 4) { const grey = 0.3 * d[i] + 0.6 * d[i + 1] + 0.1 * d[i + 2]; [d[i], d[i + 1], d[i + 2]] = kind === "grey" ? [0.8 * grey, 0.8 * grey, 0.8 * grey] : [45 + 0.75 * grey, 30 + 0.72 * grey, 10 + 0.45 * grey]; }
      pen.putImageData(p, 0, 0); return c.toDataURL("image/jpeg", 0.93).split(",")[1];
    }, [kind, Buffer.from(await Bun.file(LARGE).bytes()).toString("base64")] as const);
    await this.page.locator("input[type=file]").setInputFiles({ name: `${kind}.jpg`, mimeType: "image/jpeg", buffer: Buffer.from(data, "base64") });
  }
  /** From the choice of a photo to the click that brings its colours back. */
  async photo(file = PHOTO) { await this.hears(OWN.pick); await this.fits("pick"); await this.take(file); await this.hears(OWN.yours(this.finger)); await this.page.waitForTimeout(700); await this.fits("yours"); await this.lacks("Save my photo"); await this.click(SAIL); await this.hears(GONE); }
  /** The file that the page hands over: how large it is, and whether its colours are back. */
  async kept() {
    return this.page.evaluate(async () => {
      const link = document.querySelector<HTMLAnchorElement>("nav a[download]"), image = new Image(); let file: File | undefined;
      if (!link) { Object.defineProperty(navigator, "share", { value: async (d: ShareData) => { file = d.files![0]; } }); [...document.querySelectorAll("button")].find((b) => b.textContent === "Keep my photo")!.click(); } // a phone's own way of keeping it
      image.src = link ? link.href : URL.createObjectURL(file!); await image.decode();
      const c = document.createElement("canvas"), pen = c.getContext("2d")!; c.width = c.height = 1; pen.drawImage(image, image.width * 0.35, image.height * 0.3, 8, 8, 0, 0, 1, 1); // on the big sail
      const [r, g, b] = pen.getImageData(0, 0, 1, 1).data; return { name: link?.download ?? file!.name, wide: image.width, grey: Math.max(r, g, b) - Math.min(r, g, b) < 16 };
    });
  }
  /** Waits until the button for help comes, presses it, and hears the step once more in other words. The ring is there, and everything still fits. */
  async stuck(at: Snag, others = "") {
    await this.lacks("I’m stuck"); await this.press("I’m stuck"); await this.hears(tip(at, this.finger)); await this.lacks("I’m stuck"); if (!this.finger || !(await this.page.locator(".mate").count())) await this.page.locator(".noted").waitFor({ timeout: 8000 }).catch(() => { throw new Error(`nobody noted "${at}"`); }); await this.page.waitForTimeout(700);
    if ((await this.page.locator(".ring").count()) !== (at === "undo" || at === "own" ? 0 : 1)) throw new Error(`the ring for "${at}" is wrong`);
    const { width, height } = this.page.viewportSize()!, room = width > 960 || (width <= 640 && height > 700), manual = await this.page.locator(".manual a:visible").count(); if (manual !== (room && (at === "click" || at === "undo" || at === "own") ? 1 : 0)) throw new Error(`the manual's line for "${at}" is ${manual ? "there" : "missing"}`);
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
    const out = await this.page.evaluate(() => [...document.querySelectorAll(".gate, .say p, .manual, .noted, .with, .invite p, .invite input, nav button:not(.helper), nav a")].flatMap((e) => { const r = e.getBoundingClientRect(); if (e.matches("button") && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) return `${e.textContent}: cut off`; return r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 ? [] : `${e.className || e.textContent}: ${Math.round(r.top)} to ${Math.round(r.bottom)} of ${innerHeight}`; }));
    if (out.length) throw new Error(`out of sight at "${where}": ${out.join(", ")}`);
  }
}
/** Somebody who opened a link, in a browser of their own. */
class Mate {
  private constructor(readonly page: Page, private finger: boolean) {}
  static async come(v: Visitor, link: string, finger = false, size = finger ? phone : laptop) {
    const context = await v.page.context().browser()!.newContext({ viewport: size, ...(finger ? { hasTouch: true, isMobile: true, deviceScaleFactor: 3 } : {}) });
    await context.addInitScript((me) => { const Real = WebSocket; (window as any).WebSocket = Object.assign(function (url: string, protocols?: string[]) { return new Real(String(url).includes("/screen?kind=") ? `${url}&me=${me}&watch=1` : url, protocols); }, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3, prototype: Real.prototype }); }, await v.page.evaluate(() => (window as any).me as string));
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
const TURN = "Your turn.", DRAG = "Now drag the box", TAP = "Now tap OK", PRESS = "Now press OK", NONE = "No computer would start this time."; // the teacher goes on 3 s after the good click, if the visitor hasn't done so by then
const CLUE = reply("white", "sail"), GREEN = reply("green", "boat"), KEPT = "Kept.", END = "One click, and all that pink", LATE = "Your computer is taking too long.", LOST = "The connection dropped.", BAR: Spot = [LEVELS.x + 260, LEVELS.y + 13];
const GONE = "The pink is gone.", WRAP = "That’s a wrap.", SETS = ["open Levels", "linear", "your turn"].map((s) => ownSay(s, 0.5)!), SENT = [OWN.pick, OWN.sending, ...SETS], LESSON = [DONE, KEPT, ...UNDONE, RETURNING, END], CANCEL: Spot = [1137, 639], RESET: Spot = [1046, 639];
const NOTHING = reply("pink"), SLOW = onItsWay(false), BLIND = "Your browser hides pictures", AWAY = "You left the page,", HERE = "Your computer is here, and its time is running.", COVERED = "The box is in front of the big sail.", MOVES = "It moves, because", OTHER = "You asked for a computer in another tab,";

type Check = { name: string; lines?: string[]; rooms?: string[]; convex?: string; film?: string; odd?: string; phone?: boolean; sideways?: boolean; size?: [number, number]; safari?: boolean; late?: boolean; watch?: boolean; queue?: boolean; spent?: boolean; voice?: "film" | "turn"; play: (v: Visitor) => Promise<unknown>; says: string[]; dots?: number };
const finger: Pick<Check, "phone" | "play" | "says" | "dots"> = {
  phone: true, dots: 2, says: [opening(true), GREEN, DONE, TAP, ...LESSON.slice(1)],
  play: async (v) => { await v.click(JACKET); await v.hears(GREEN); await v.click(SAIL); await v.hears(TAP); await v.page.waitForTimeout(900); await v.click([OK[0] - 30, OK[1] + 32]); await v.hears(KEPT); await v.page.waitForTimeout(700); await v.hold(); }, // a thumb that lands just below OK
};
/** The lesson, a photo of their own, and the credits. */
const whole = (file: string, words: RegExp, wide: number) => async (v: Visitor) => {
  await v.lesson(); await v.press("Do this to your own photo"); await v.photo(file); await v.press("Save my photo"); await v.hears(OWN.saved);
  await v.page.getByText(words).waitFor(); await v.page.waitForTimeout(500); await v.fits("saved");
  const is = await v.kept(); if (is.wide !== wide || !is.grey) throw new Error(`the page hands over ${JSON.stringify(is)}`);
  await v.press("Finish"); await v.hears(WRAP); await v.fits("over"); const roll = await v.page.locator(".credits").innerText(); for (const w of ["Mike Lien", "Convex", "wiped here, yours to keep", "The End"]) if (!roll.includes(w)) throw new Error(`"${w}" is not in the credits: ${roll}`);
};
const WHOLE = (finger: boolean) => [opening(finger), ...LESSON, ...SENT, OWN.yours(finger), GONE, OWN.saving, OWN.saved, WRAP], SMALL = /960 × 648 dots, just as GIMP saved it/, FULL = /2,000 × 1,350 dots\. Your browser gave/;
const recorded = async (v: Visitor) => { await v.hears(LATE); await v.click(JACKET); await v.hears(GREEN); await v.click(SAIL); await v.hears(CLUE); };
/** `late`: from a slow place the computer may come after the recording took over. Then the visitor takes it as soon as the page offers it, 15 s later at most. */
const plain: Pick<Check, "play" | "says"> = { says: [TURN, DONE], play: async (v) => { await v.click(SAIL); await v.hears(DONE); } };
const checks: Check[] = [
  { // Convex would think that they left, and wipe their computer after a minute or so
    name: "Convex: silent in the middle of a turn", convex: '"step":"click"', says: [TURN, DONE, GREEN], dots: 2,
    play: async (v) => { await v.click(SAIL); await v.hears(DONE); await v.page.waitForTimeout(80_000); await v.click(JACKET); await v.hears(GREEN); },
  },
  {
    name: "a line that is 4 s late", lines: ["slow4"], says: [TURN, SLOW, ...LESSON], dots: 1,
    play: async (v) => { await v.click(SAIL); await v.hears(DONE); await v.page.waitForTimeout(6500); await v.click(OK); await v.hears(KEPT); await v.hold(); },
  },
  { name: "a finger", ...finger },
  { name: "a finger, in Safari's engine", safari: true, ...finger },
  {
    name: "a phone held sideways", ...finger, sideways: true, dots: undefined, says: [opening(true), GREEN, DONE],
    play: async (v) => {
      await v.click(JACKET); await v.hears(GREEN); await v.click(SAIL); await v.hears(DONE);
      const all = await v.page.evaluate(() => [".gate", ".say p", "nav"].map((q) => { const r = document.querySelector(q)!.getBoundingClientRect(); return { q, wide: Math.round(r.width), fits: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth }; }));
      if (all[0].wide < 480 || all.some((a) => !a.fits)) throw new Error(`the page doesn't fit: ${JSON.stringify(all)}`);
    },
  },
  {
    name: "a mouse", dots: 3, says: [opening(false), GREEN, reply("other", "sea"), DONE, DRAG, HIDDEN, "It’s a real window", ...LESSON.slice(1)],
    play: async (v) => {
      await v.click(JACKET); await v.hears(GREEN); await v.click(SEA); await v.hears(reply("other", "sea")); await v.click(SAIL); await v.hears(DRAG);
      const low: Spot = [BAR[0] - 200, BAR[1] + 230], to: Spot = [BAR[0] - 456, BAR[1] + 54]; await v.drag(BAR, low); await v.hears(HIDDEN); await v.page.waitForTimeout(500); await v.drag(low, to); await v.hears("It’s a real window"); await v.click([OK[0] - 456, OK[1] + 54]); await v.hears(KEPT); await v.hold();
    },
  },
  { name: "own photo: with a mouse, in full size", says: WHOLE(false), play: whole(LARGE, FULL, 2000) },
  {
    name: "stuck at every step, with a mouse", says: [opening(false), tip("click", false), DONE, DRAG, tip("drag", false), "It’s a real window", tip("ok", false), KEPT, tip("undo", false), ...LESSON.slice(2), WRAP],
    play: async (v) => {
      await v.stuck("click"); await v.click(SAIL); await v.hears(DONE); await v.hears(DRAG); await v.stuck("drag"); await v.drag(BAR, [BAR[0] - 40, BAR[1] + 40]); await v.hears("It’s a real window"); await v.stuck("ok"); await v.click([OK[0] - 40, OK[1] + 40]); await v.hears(KEPT); await v.stuck("undo"); await v.hold();
      await v.press("Finish"); await v.hears(WRAP); const roll = await v.page.locator(".credits").innerText(); if (!roll.includes("Firecrawl")) throw new Error(`the credits forget the manual: ${roll}`);
    },
  },
  ...([[375, 553], [390, 844], [667, 331]] as [number, number][]).map((size): Check => ({
    name: `stuck on a phone, ${size.join(" x ")}`, size, phone: true, says: [opening(true), tip("click", true), DONE, TAP, tip("ok", true), KEPT, tip("undo", true), ...LESSON.slice(2), OWN.pick, OWN.sending, ...SETS, OWN.yours(true), tip("own", true), GONE],
    play: async (v) => { await v.stuck("click"); await v.press("Tap the sail for me"); await v.hears(TAP); await v.stuck("ok"); await v.press("Press OK for me"); await v.hears(KEPT); await v.stuck("undo"); await v.hold(); await v.press("Do this to your own photo"); await v.hears(OWN.pick); await v.take(); await v.hears(OWN.yours(true)); await v.stuck("own"); await v.click(SAIL); await v.hears(GONE); },
  })),
  {
    name: "a friend shows the way, with a mouse", says: [opening(false), DONE, DRAG, "It’s a real window", KEPT, ...LESSON.slice(2), WRAP], dots: 1,
    play: async (v) => {
      const shot = (n: string) => (process.env.SHOTS ? v.page.screenshot({ path: `${process.env.SHOTS}/with-friend-${n}.png` }) : undefined);
      const link = await v.asks(); await v.page.waitForTimeout(500); await shot("card"); const f = await Mate.come(v, link); await f.hears(task("click", false)); await v.with("Your friend is here"); if (await v.page.locator(".invite").count()) throw new Error("the card is still there");
      await f.says("Ade"); await v.with("Ade is here"); await f.moves(SAIL); await v.meets(SAIL); await f.says("This big one here"); await v.with("Ade: “This big one here”");
      await f.click(SAIL); await v.page.locator(".here").waitFor(); await shot("here"); await f.shot("here"); await v.page.waitForTimeout(1500); if ((await v.said()).some((w) => w.startsWith(DONE))) throw new Error("the friend clicked without being allowed to");
      await v.click(SAIL); await v.hears(DRAG); await f.hears(task("drag", false)); await v.press("Let Ade click"); await f.hears(LENT); await v.with("has the mouse");
      await f.drag(BAR, [BAR[0] - 40, BAR[1] + 40]); await v.hears("It’s a real window"); await v.page.waitForTimeout(600); await f.click([OK[0] - 40, OK[1] + 40]); await v.hears(KEPT); await v.press("Take the mouse back"); await f.hears(task("undo", false)); await v.hold(); await f.hears(task("end", false)); await shot("end");
      await v.press("Finish"); await v.hears(WRAP); const roll = await v.page.locator(".credits").innerText(); if (!roll.includes("The helping hand") || !roll.includes("Ade")) throw new Error(`the credits forget the friend: ${roll}`); await f.hears(OVER);
    },
  },
  ...([[390, 844], [375, 553], [667, 331]] as [number, number][]).map((size): Check => ({
    name: `a friend clicks for a phone, ${size.join(" x ")}`, size, phone: true, says: [opening(true), DONE, TAP, KEPT, tip("undo", true), ...LESSON.slice(2)], dots: 1,
    play: async (v) => {
      const f = await Mate.come(v, await v.asks(), true, { width: size[0], height: size[1] }); await f.hears(task("click", true)); await v.with("Your friend is here"); await v.press("Let your friend click"); await f.hears(LENT); await v.fits("a friend is in"); await f.shot(`phone-${size[0]}`); if (process.env.SHOTS) await v.page.screenshot({ path: `${process.env.SHOTS}/with-friend-phone-${size[0]}.png` });
      await f.click(SAIL); await v.hears(TAP); await f.page.waitForTimeout(1200); await v.fits("a friend has clicked"); await f.click([OK[0] - 30, OK[1] + 12]); await v.hears(KEPT); await v.fits("kept, with a friend");
      await f.says("Maximiliana-Jane"); await v.with("Maximiliana-Jane has the mouse"); await v.press("Take the mouse back"); await v.with("Maximiliana-Jane is here"); await v.stuck("undo", "-friend"); await v.hold(); await v.fits("end, with a friend"); await f.leaves(); await v.with("Waiting for your friend"); await v.fits("end, and the friend has gone"); // the longest name there can be
    },
  })),
  {
    name: "a friend: one goes, one waits, and a link that is too old", says: [opening(false), DONE, DRAG, "Time’s up."],
    play: async (v) => {
      const link = await v.asks(), one = await Mate.come(v, link); await one.hears(task("click", false)); await v.with("Your friend is here"); const two = await Mate.come(v, link); await two.hears(TAKEN);
      await one.page.reload(); await one.hears(task("click", false)); await one.leaves(); await v.with("Waiting for your friend"); await two.hears(task("click", false)); await v.with("Your friend is here"); await two.moves(JACKET); await v.meets(JACKET);
      await v.press("Let your friend click"); await two.hears(LENT); await two.moves(BAR); await two.page.mouse.down(); await two.moves([BAR[0] - 60, BAR[1] + 60]); await v.meets([BAR[0] - 60, BAR[1] + 60]); await v.press("Take the mouse back"); await v.page.waitForTimeout(600); // in the middle of a drag. The button must not stay down
      await v.click(SAIL); await v.hears(DRAG); await two.page.close(); await v.with("Waiting for your friend", 40_000); await v.hurry(1); await v.hears("Time’s up."); const late = await Mate.come(v, link); await late.hears(OVER);
    },
  },
  { name: "stuck without any computer", lines: ["never"], says: [LATE, tip("click", false), CLUE], play: async (v) => { await v.hears(LATE); await v.stuck("click", "-recording"); await v.press("Click the sail for me"); await v.hears(CLUE); await v.lacks("I’m stuck"); } },
  { name: "own photo: with a finger", phone: true, says: WHOLE(true), play: whole(PHOTO, SMALL, 960) },
  { name: "own photo: with a finger, in Safari's engine", safari: true, phone: true, says: WHOLE(true), play: whole(LARGE, FULL, 2000) },
  ...([[375, 553], [390, 664], [360, 560]] as [number, number][]).map((size): Check => ({ name: `own photo: a small phone, ${size.join(" x ")}`, size, phone: true, says: WHOLE(true), play: whole(PHOTO, SMALL, 960) })),
  ...([[1366, 625], [1100, 500], [1024, 700]] as [number, number][]).map((size): Check => ({ name: `own photo: a small window, ${size.join(" x ")}`, size, says: WHOLE(false), play: whole(PHOTO, SMALL, 960) })),
  ...([[844, 390], [667, 331]] as [number, number][]).map((size): Check => ({ name: `own photo: a phone held sideways, ${size.join(" x ")}`, size, phone: true, says: WHOLE(true), play: whole(PHOTO, SMALL, 960) })),
  {
    name: "own photo: not a photo at all, a line that breaks, and a wrong spot", rooms: ["cut", ""], says: [TURN, ...LESSON, OWN.pick, OWN.sending, OWN.unreadable, OWN.sending, ...SETS, OWN.yours(false), "Now it leans to green.", "The green is gone."],
    play: async (v) => { await v.lesson(); await v.press("Do this to your own photo"); await v.take(`${import.meta.dir}/../package.json`); await v.hears(OWN.unreadable); await v.take(); await v.hears(OWN.yours(false)); await v.page.waitForTimeout(500); await v.click([419, 429]); await v.hears("Now it leans"); await v.click(SAIL); await v.hears("The green is gone."); },
  },
  {
    name: "own photo: a darkroom that never works", rooms: ["cut"], says: [TURN, ...LESSON, OWN.pick, OWN.sending, OWN.failed, END],
    play: async (v) => { await v.lesson(); await v.press("Do this to your own photo"); await v.take(); await v.hears(OWN.failed); await v.press("Back"); await v.hears(END, 5000, 1); },
  },
  {
    name: "own photo: a fresh GIMP, and time runs out", rooms: ["fresh"], says: [TURN, ...LESSON, OWN.pick, OWN.sending, OWN.fresh, ...SETS, OWN.yours(false), GONE, OWN.late, OWN.saved, "Time’s up."],
    play: async (v) => {
      await v.lesson(); await v.press("Do this to your own photo"); await v.photo(); await v.hurry(11);
      await v.hears(OWN.saved); await v.hears("Time’s up."); if (!(await v.kept()).grey) throw new Error("the photo is gone");
    },
  },
  {
    name: "own photo: in a second computer", says: [TURN, ...LESSON, WRAP, OWN.pick, OWN.computer, OWN.sending, ...SETS, OWN.yours(false), GONE, OWN.saving, OWN.saved, WRAP],
    play: async (v) => {
      await v.lesson(); await v.press("Finish"); await v.page.getByRole("button", { name: "Go again (your last turn today)" }).waitFor();
      await v.press("Bring back your own photo"); await v.photo(); await v.press("Save my photo"); await v.hears(OWN.saved); await v.press("Finish"); await v.page.getByRole("button", { name: "Go again (recording only)" }).waitFor();
      if (await v.page.getByRole("button", { name: "Another photo" }).count()) throw new Error("it offers a computer that the visitor can't get");
    },
  },
  {
    name: "own photo: the box closed, kept, and one more try", says: [TURN, ...LESSON, ...SENT, OWN.yours(false), OWN.closed, ...SETS, OWN.yours(false), GONE, OWN.kept, OWN.back, ...SETS, OWN.yours(false), GONE],
    play: async (v) => { await v.lesson(); await v.press("Do this to your own photo"); await v.hears(OWN.pick); await v.take(); await v.hears(OWN.yours(false)); await v.page.waitForTimeout(600); await v.click(CANCEL); await v.hears(OWN.yours(false), 45_000, OWN.closed); await v.page.waitForTimeout(600); await v.click(SAIL); await v.hears(GONE); await v.click(OK); await v.hears(OWN.kept); await v.press("Try another spot"); await v.hears(OWN.yours(false), 45_000, OWN.back); await v.page.waitForTimeout(600); await v.click(SAIL); await v.hears(GONE, 45_000, OWN.back); },
  },
  {
    name: "own photo: a yellow one, in full size, and a second one before the first is downloaded", says: [TURN, ...LESSON, ...SENT, OWN.yours(false), "The yellow is gone.", OWN.saving, OWN.saved, ...SENT, OWN.yours(false), WRAP],
    play: async (v) => {
      await v.lesson(); await v.press("Do this to your own photo"); await v.hears(OWN.pick); await v.other("yellow"); await v.hears(OWN.yours(false)); await v.page.waitForTimeout(700); await v.click(SAIL); await v.hears("The yellow is gone."); await v.press("Save my photo"); await v.hears(OWN.saved); await v.page.getByText(FULL).waitFor();
      await v.press("Another photo"); await v.hears(OWN.pick, 5000, 1); const first = await v.kept(); if (first.wide !== 2000) throw new Error(`while choosing, the page hands over ${JSON.stringify(first)}`);
      await v.take(); await v.hears(OWN.yours(false), 45_000, OWN.pick); await v.press("Finish"); await v.hears(WRAP); await v.page.getByRole("button", { name: "Go on with your photo" }).waitFor(); if ((await v.kept()).wide !== 2000) throw new Error("the first photo is gone");
    },
  },
  {
    name: "own photo: an upright one, a click beside it, and a drag across it", says: [TURN, ...LESSON, ...SENT, OWN.yours(false), OWN.beside(false), GONE],
    play: async (v) => { await v.lesson(); await v.press("Do this to your own photo"); await v.hears(OWN.pick); await v.other("upright"); await v.hears(OWN.yours(false)); await v.page.waitForTimeout(700); await v.click([90, 300]); await v.hears(OWN.beside(false)); await v.lacks("Save my photo"); await v.drag([300, 420], [386, 330]); await v.hears(GONE); }, // the dropper follows a mouse that is held down
  },
  {
    name: "own photo: a busy GIMP, which draws long after the hand is done", rooms: ["busy"], says: [TURN, ...LESSON, ...SENT, OWN.yours(false), OWN.beside(false), GONE],
    play: async (v) => { await v.lesson(); await v.press("Do this to your own photo"); await v.hears(OWN.pick); await v.other("upright"); await v.hears(OWN.yours(false)); await v.page.waitForTimeout(300); await v.click([90, 300]); await v.hears(OWN.beside(false)); await v.click([386, 330]); await v.page.waitForTimeout(200); await v.click([1000, 192]); await v.hears(GONE); }, // and a quick second click, which GIMP does nothing with
  },
  {
    name: "own photo: time runs out while choosing the next one", says: [TURN, ...LESSON, ...SENT, OWN.yours(false), GONE, OWN.pick, OWN.anew("Time’s up."), OWN.computer, OWN.sending, ...SETS, OWN.yours(false)],
    play: async (v) => {
      await v.lesson(); await v.press("Do this to your own photo"); await v.photo(); await v.press("Another photo"); await v.hears(OWN.pick, 5000, 1); await v.hurry(11);
      await v.page.locator("nav a[download]").waitFor({ timeout: 15_000 }); if (!(await v.kept()).grey) throw new Error("the photo wasn't saved in time"); // without disturbing whoever is choosing
      await v.hears(OWN.anew("Time’s up."), 20_000); await v.take(); await v.hears(OWN.yours(false), 45_000, OWN.anew("Time’s up."));
    },
  },
  {
    name: "own photo: chosen in the last second", says: [TURN, ...LESSON, ...SENT, OWN.yours(false), GONE, OWN.pick, OWN.sending, OWN.computer, OWN.sending, ...SETS, OWN.yours(false)],
    play: async (v) => {
      await v.lesson(); await v.press("Do this to your own photo"); await v.photo(); await v.press("Another photo"); await v.hears(OWN.pick, 5000, 1);
      await v.page.evaluate(() => { const real = HTMLImageElement.prototype.decode; HTMLImageElement.prototype.decode = async function () { await new Promise((r) => setTimeout(r, 4000)); return real.call(this); }; }); // a browser that takes long to open it
      await v.hurry(2); await v.take(); await v.hears(OWN.yours(false), 60_000, OWN.pick);
    },
  },
  {
    name: "own photo: a grey one, kept with OK", says: [TURN, ...LESSON, ...SENT, OWN.yours(false), "?Nothing changed, so", OWN.kept, OWN.back, ...SETS, OWN.yours(false), "Nothing changed, so that spot was grey already.", OWN.kept, OWN.saving, OWN.saved],
    play: async (v) => {
      await v.lesson(); await v.press("Do this to your own photo"); await v.hears(OWN.pick); await v.other("grey"); await v.hears(OWN.yours(false)); await v.page.waitForTimeout(700);
      await v.click(SAIL); await v.page.waitForTimeout(300); await v.click(OK);
      if (process.env.REAL) await v.hears(OWN.kept, 8000).catch(async () => { await v.hears("Nothing changed, so", 1000); await v.click(OK); }); // a real GIMP can lose a click that comes so soon. Then the teacher answers the first one.
      await v.hears(OWN.kept); await v.press("Try another spot"); await v.hears(OWN.yours(false), 45_000, OWN.back); await v.page.waitForTimeout(700); // OK before the teacher could answer
      await v.click(SAIL); await v.hears("Nothing changed, so", 45_000, OWN.back); await v.click(OK); await v.hears(OWN.kept, 20_000, 1); await v.page.waitForTimeout(3000); await v.press("Save my photo"); await v.hears(OWN.saved);
    },
  },
  {
    name: "own photo: never saved, and time runs out in the next turn", says: [TURN, ...LESSON, ...SENT, OWN.yours(false), GONE, WRAP, ...["brighter", "your turn"].map((s) => SAY[s]), TURN, ...LESSON, OWN.pick, "Time’s up."],
    play: async (v) => { // the lesson's own photo must not come back as theirs
      await v.lesson(); await v.press("Do this to your own photo"); await v.photo(); await v.press("Finish"); await v.press("Go again (your last turn today)"); await v.hears(opening(false), 60_000, 1); await v.page.waitForTimeout(500);
      const early = (await v.page.evaluate(() => (window as any).heads as string[])).filter((h) => h.startsWith("You’ve had your turns")); if (early.length) throw new Error("before the last turn the page says that there is none");
      await v.click(SAIL); await v.hears(DONE, 45_000, 1); await v.page.waitForTimeout(500); await v.click(OK); await v.hears(KEPT, 45_000, 1); await v.page.waitForTimeout(700); await v.hold(1);
      await v.press("Do this to your own photo"); await v.hears(OWN.pick, 5000, 1); await v.hurry(11); await v.page.waitForTimeout(5000);
      if (await v.page.locator("nav a[download]").count()) throw new Error("it hands over a photo that isn't theirs"); await v.hears("Time’s up.", 20_000);
    },
  },
  {
    name: "own photo: after half a minute in line", says: [TURN, ...LESSON, WRAP, OWN.pick, OWN.computer, "Every computer is busy.", OWN.computer, OWN.sending, ...SETS, OWN.yours(false)],
    play: async (v) => { await v.lesson(); await v.press("Finish"); await v.press("Bring back your own photo"); await v.pretend("line", 32_000); await v.take(); await v.hears("Every computer is busy."); await v.hears(OWN.yours(false), 60_000); },
  },
  {
    name: "a finger that drags the box too far", phone: true, says: [opening(true), DONE, TAP, HIDDEN, "It’s a real window", KEPT],
    play: async (v) => {
      const bar: Spot = [BAR[0], BAR[1] + 8], far: Spot = [bar[0] + 130, bar[1]]; await v.click(SAIL); await v.hears(TAP); await v.page.waitForTimeout(900); await v.swipe(bar, far); await v.hears(HIDDEN); await v.page.waitForTimeout(900);
      await v.sees(far, "the top of the box"); await v.swipe(far, [bar[0] - 60, bar[1]]); await v.hears("It’s a real window"); await v.page.waitForTimeout(900); await v.sees([OK[0] - 60, OK[1]], "OK"); await v.click([OK[0] - 60, OK[1]]); await v.hears(KEPT);
    },
  },
  {
    name: "the box in front of the big sail", says: [TURN, `?${MOVES}`, COVERED, MOVES, DONE],
    play: async (v) => { const to: Spot = [BAR[0] - 640, BAR[1] + 40]; await v.drag(BAR, to); await v.hears(COVERED); await v.page.waitForTimeout(500); await v.drag(to, BAR); await v.hears(MOVES, 45_000, COVERED); await v.click(SAIL); await v.hears(DONE); },
  },
  {
    name: "a line that breaks while everything goes backwards", lines: ["keep"], says: [TURN, DONE, KEPT, UNDONE[0], LOST, RETURNING, KEPT],
    play: async (v) => { // nobody can let go of a button that isn't there any more
      await v.click(SAIL); await v.hears(DONE); await v.page.waitForTimeout(500); await v.click(OK); await v.hears(KEPT); await v.page.waitForTimeout(700);
      await v.page.evaluate((words) => { const page = window as any, id = setInterval(() => { if (page.words.at(-1) !== words) return; clearInterval(id); page.computer.close(); }, 20); }, UNDONE[0]);
      const b = (await v.page.getByRole("button", { name: "Hold to undo" }).boundingBox())!; await v.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await v.page.mouse.down(); await v.hears(LOST); await v.page.mouse.up(); await v.hears(KEPT, 45_000, 1); await v.page.waitForTimeout(3000);
    },
  },
  {
    name: "a day without any computers left", spent: true, says: ["Today’s free computers are all used up.", GREEN, CLUE, WRAP],
    play: async (v) => {
      await v.click(JACKET); await v.hears(GREEN); await v.click(SAIL); await v.hears(CLUE); await v.press("Finish"); await v.hears(WRAP); await v.page.getByRole("button", { name: "Go again (recording only)" }).waitFor();
      await v.lacks("Bring back your own photo"); // it would go nowhere
    },
  },
  { name: "Cancel instead of OK", says: [TURN, DONE, OWN.closed, ...SETS, TURN, DONE], play: async (v) => { await v.click(SAIL); await v.hears(DONE); await v.click(CANCEL); await v.hears(TURN, 45_000, OWN.closed); await v.click(SAIL); await v.hears(DONE, 45_000, OWN.closed); } },
  { name: "Cancel, with the picture 4 s behind", lines: ["slow4"], says: [TURN, SLOW, DONE, OWN.closed, ...SETS, TURN, SLOW, DONE], play: async (v) => { await v.click(SAIL); await v.hears(DONE); await v.click(CANCEL); await v.hears(TURN, 45_000, OWN.closed); await v.click(SAIL); await v.hears(DONE, 45_000, OWN.closed); } }, // the box must not look closed again when it's already open
  // First only the picture lags. Then the darkroom's words do as well, and the teacher must not touch the colours before the page has seen the photo as it was.
  ...[["the picture 4 s", "slow4", ""], ["everything 3 s", "slow3", "slow3"]].map(([what, line, room]): Check => ({
    name: `own photo: with ${what} behind`, lines: [line], rooms: [room], says: [TURN, ...LESSON, ...SENT, OWN.yours(false), GONE, OWN.closed, ...SETS, OWN.yours(false), GONE, OWN.saving, OWN.saved],
    play: async (v) => { await v.lesson(); await v.press("Do this to your own photo"); await v.photo(); await v.click(CANCEL); await v.hears(OWN.yours(false), 60_000, OWN.closed); await v.click(SAIL); await v.hears(GONE, 45_000, OWN.closed); await v.press("Save my photo"); await v.hears(OWN.saved); },
  })),
  {
    name: "own photo: a slow line to a busy computer", lines: ["slow2-busy"], says: [TURN, ...LESSON, ...SENT, OWN.yours(false), GONE], // nobody may hear "Nothing changed" only because the answer needs so long
    play: async (v) => { await v.lesson(); await v.press("Do this to your own photo"); await v.photo(); },
  },
  { name: "OK before any click", says: [TURN, OWN.closed, ...SETS, TURN, DONE], play: async (v) => { await v.click(OK); await v.hears(TURN, 45_000, OWN.closed); await v.click(SAIL); await v.hears(DONE); } },
  { name: "Reset instead of OK, on a phone", phone: true, says: [opening(true), DONE, OWN.reset, ...SETS, opening(true), DONE], play: async (v) => { await v.click(SAIL); await v.hears(TAP); await v.page.waitForTimeout(900); await v.click(RESET); await v.hears(TURN, 45_000, OWN.reset); await v.page.waitForTimeout(500); await v.click(SAIL); await v.hears(DONE, 45_000, OWN.reset); } },
  {
    name: "Skip while the computer is already coming", watch: true, says: [TURN, DONE, KEPT, WRAP],
    play: async (v) => { // it must neither throw that computer away nor go back in the film
      await v.click(SAIL); await v.hears(DONE);
      const { asks, words } = await v.page.evaluate(() => ({ asks: (window as any).asks as number, words: (window as any).words as string[] })), last = words.indexOf(SKIPPED(false));
      if (asks !== 1) throw new Error(`it asked for a computer ${asks} times`); if (last < 0 || words.slice(last).some((w) => Object.values(SAY).includes(w))) throw new Error(`the film went back: ${words.join(" / ")}`);
      await v.click(OK); await v.hears(KEPT); await v.press("Finish"); await v.page.getByRole("button", { name: "Go again (your last turn today)" }).waitFor();
    },
  },
  {
    name: "a place in line that is lost", queue: true, says: ["Every computer is busy. You’re in line. Click", GREEN, "You lost your place in line."],
    play: async (v) => { await v.pretend("mute", 200_000); await v.click(JACKET); await v.hears(GREEN); await v.lacks("Start again"); await v.hears("You lost your place in line.", 100_000); await v.page.getByRole("button", { name: "Start again" }).waitFor(); },
  },
  {
    name: "a keyboard and nothing else", says: [TURN, ...LESSON], dots: 1,
    play: async (v) => {
      const { keyboard } = v.page, to = async (name: string) => { for (let i = 0; i < 12; i++) { if ((await v.page.evaluate(() => document.activeElement?.textContent)) === name) return; await keyboard.press("Tab"); } throw new Error(`the Tab key never reaches "${name}"`); };
      await to("Click the sail for me"); if (!(await v.page.locator(".helper").evaluate((e) => e.getBoundingClientRect().width > 100))) throw new Error("the button for the keyboard stays out of sight"); await keyboard.press("Enter"); await v.hears(PRESS);
      await to("Press OK for me"); await keyboard.press("Enter"); await v.hears(KEPT); await to("Hold to undo everything"); await keyboard.down("Space"); await v.hears(UNDONE.at(-1)!); await keyboard.up("Space"); await v.hears(END);
    },
  },
  {
    name: "the teacher's voice, from the first second to the credits", voice: "film", says: [TURN, DONE, DRAG, HIDDEN, "It’s a real window", ...LESSON.slice(1), ...SENT, OWN.yours(false), GONE, OWN.saving, OWN.saved, WRAP],
    play: async (v) => {
      await v.listens(); await v.click(SAIL); await v.hears(DONE); await v.listens(); await v.hears(DRAG); await v.listens(); const low: Spot = [BAR[0] - 200, BAR[1] + 230], to: Spot = [BAR[0] - 456, BAR[1] + 54]; await v.drag(BAR, low); await v.hears(HIDDEN); await v.listens();
      await v.drag(low, to); await v.hears("It’s a real window"); await v.listens(); await v.click([OK[0] - 456, OK[1] + 54]); await v.hears(KEPT); await v.listens(); await v.hold(); await v.listens();
      await v.press("Do this to your own photo"); await v.listens(); await v.photo(); await v.listens(); await v.press("Save my photo"); await v.hears(OWN.saved); await v.listens(); await v.press("Finish"); await v.hears(WRAP); await v.listens(); await v.heardAll();
      const roll = await v.page.locator(".credits").innerText(); if (!/an AI voice, \d\d sentences/.test(roll)) throw new Error(`the voice is not in the credits: ${roll}`);
    },
  },
  ...[["the teacher's voice on a phone, switched on and off in the turn", false], ["the teacher's voice on a phone, in Safari's engine", true]].map(([name, safari]) => ({
    name, safari, voice: "turn", phone: true, says: [opening(true), DONE, TAP, KEPT],
    play: async (v) => {
      const number = () => v.page.evaluate(() => (window as any).spoken.length);
      if (await number()) throw new Error("the teacher speaks before anybody asked for it");
      await v.press("Sound: hear the teacher"); await v.listens(); await v.click(SAIL); await v.hears(DONE); await v.listens();
      await v.press("AI voice on"); const before = await number(); if (!(await v.page.evaluate(() => (window as any).voice.paused))) throw new Error("the voice goes on after it was switched off");
      await v.hears(TAP); await v.page.waitForTimeout(900); await v.click(OK); await v.hears(KEPT); await v.page.waitForTimeout(1200); if ((await number()) !== before) throw new Error("the teacher goes on speaking");
    },
  }) as Check),
  { name: "a restless mouse and a double click", says: [TURN, DONE], dots: 1, play: async (v) => { await v.click(SAIL); await v.roam(3000); await v.click(SAIL); await v.click(SAIL); await v.roam(5000); } },
  { name: "a click that gets lost", lines: ["deaf"], says: [TURN, NOTHING, DONE], dots: 1, play: async (v) => { await v.click(SAIL); await v.roam(3000); await v.hears(NOTHING, 3000); await v.click(SAIL); await v.hears(DONE); } },
  { name: "a thin line", lines: ["thin"], says: [TURN, SLOW, DONE], dots: 1, play: async (v) => { await v.click(SAIL); await v.roam(3000); await v.hears(DONE); await v.roam(3000); } },
  { name: "a far line, a second for every answer", lines: ["far1"], ...plain },
  { name: "a phone with a broken video decoder", odd: "video", ...plain },
  { name: "a browser that hides pictures from pages", odd: "blind", says: [BLIND, GREEN, CLUE], play: async (v) => { await v.click(JACKET); await v.hears(GREEN); await v.click(SAIL); await v.hears(CLUE); if (await v.calls()) throw new Error("it asked for a computer that nobody can use"); } },
  { name: "a line that breaks while the film still plays", lines: ["cut", ""], says: [TURN, DONE], play: async (v) => { await v.click(SAIL); await v.hears(DONE); if ((await v.calls()) !== 2) throw new Error(`${await v.calls()} calls to the computer, not 2`); } },
  { name: "leaving the page and coming back", says: [TURN, DONE, AWAY], play: async (v) => { await v.click(SAIL); await v.hears(DONE); await v.page.evaluate(() => { dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })); }); await v.hears(AWAY); } },
  {
    name: "a second tab", says: [TURN, DONE, OTHER],
    play: async (v) => { await v.click(SAIL); await v.hears(DONE); const tab = new Visitor(await v.page.context().newPage(), false, true); await tab.arrive(); await v.hears(OTHER); await tab.hears(TURN); await tab.click(SAIL); await tab.hears(DONE); },
  },
  { name: "the film breaks off", film: "breaks", ...plain },
  { name: "the film goes silent", film: "silent", ...plain },
  { name: "Convex: the line hangs at the start", convex: "hangs", late: true, ...plain },
  { name: "Convex: silent when the page asks for a computer", convex: "admission:ask", late: true, ...plain },
  { name: "Convex: silent when the computer should start", convex: "daytona:bring", late: true, ...plain },
  { name: "Convex: silent when the computer is there", convex: '"address"', late: true, ...plain },
  { name: "a wrong computer, then a right one", lines: ["wrong", ""], ...plain },
  { name: "nothing but wrong computers", lines: ["wrong"], says: [LATE, GREEN, CLUE], play: recorded },
  { name: "no computer at all", lines: ["never"], says: [LATE, GREEN, CLUE, NONE, WRAP], play: async (v) => { await recorded(v); await v.hears(NONE, 80_000); await v.press("Finish"); await v.hears(WRAP); const roll = await v.page.locator(".credits").innerText(); if (/Daytona|noVNC/.test(roll) || !roll.includes("in a recording")) throw new Error(`the credits name what never ran: ${roll}`); } },
  { name: "a computer that comes late", lines: ["late"], says: [LATE, GREEN, CLUE, HERE, TURN, DONE], play: async (v) => { await recorded(v); await v.hears(HERE); await v.press("Your computer is ready"); await v.hears(TURN); await v.click(SAIL); await v.hears(DONE); } },
  { name: "a line that drops", lines: ["drop"], says: [TURN, DONE, LOST, DONE], play: async (v) => { await v.click(SAIL); await v.hears(DONE); await v.hears(DONE, 20_000, 1); } },
  { name: "a line that dies without a word", lines: ["dead"], says: [TURN, SLOW, LOST, NOTHING], play: async (v) => { await v.click(JACKET); await v.hears(NOTHING); } }, // the pretend computer forgot the click
];

if (process.env.REAL && !process.argv[2]) { console.error("Say which visitors get a real computer."); process.exit(1); }
const voiced = await Bun.file(`${import.meta.dir}/../src/voice/teacher.json`).exists(); // see dev/voice.ts
const wanted = checks.filter((c) => new RegExp(process.argv[2] ?? "").test(c.name) && (!c.safari || process.env.SAFARI) && (!c.voice || voiced));
const engines = new Map<string, Promise<Browser>>(), engine = (safari = false) => engines.get(`${safari}`) ?? engines.set(`${safari}`, safari ? webkit.launch({ executablePath: process.env.SAFARI }) : chromium.launch({ channel: "chrome" })).get(`${safari}`)!;
async function run(c: Check) {
  const from = Date.now(), context = await (await engine(c.safari)).newContext({ viewport: c.size ? { width: c.size[0], height: c.size[1] } : c.sideways ? { width: phone.height, height: phone.width } : c.phone ? phone : laptop, ...(c.phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 3 } : {}) }), errors: string[] = [];
  let page: Page | undefined;
  try {
    await context.addInitScript(prepare, { lines: c.lines ?? [""], rooms: c.rooms ?? [""], convex: c.convex, film: c.film, odd: c.odd, queue: c.queue, spent: c.spent, silent });
    page = await context.newPage(); const v = new Visitor(page, !!c.phone, !c.safari); if (c.size) v.sizes = true;
    if (process.env.LOG) page.on("console", (m) => console.log(`      ${((Date.now() - from) / 1000).toFixed(1)} ${c.name}: ${m.text().slice(0, 200)}`));
    page.on("pageerror", (e) => errors.push(e.message)); page.setDefaultTimeout(45_000);
    if (c.watch) { await page.goto(PAGE); await page.waitForFunction(() => (window as any).asks > 0, undefined, { timeout: 90_000 }); await v.press("Skip to my turn"); } // the film, until the page asks for a computer
    else if (c.voice === "film") {
      await page.goto(PAGE); await v.press("Sound: hear the teacher"); await v.listens(); await page.waitForFunction(() => (window as any).spoken.length > 1); await page.waitForTimeout(700); await v.press("Pause");
      const still = () => page!.evaluate(() => { const { paused, currentTime } = (window as any).voice; return [paused, currentTime]; }), one = await still(); await page.waitForTimeout(800); const two = await still(); if (!two[0] || one[1] !== two[1]) throw new Error("the voice goes on although the film is paused");
      await v.press("Play"); await page.waitForFunction(() => (window as any).words.some((w: string) => w.startsWith("Your turn")), undefined, { timeout: 100_000 });
    } else await v.arrive();
    const late = c.late || !!process.env.REAL; // Daytona is out of room now and then
    if (late) { await page.waitForFunction(() => (window as any).words.some((w: string) => /^Your (turn|computer is taking)/.test(w))); if ((await v.said())[0].startsWith(LATE)) await page.getByRole("button", { name: "Your computer is ready" }).click({ timeout: process.env.REAL ? 45_000 : 15_000 }); }
    if (c.says[0] !== LATE) { await v.hears(c.says[0]); await page.waitForTimeout(500); }
    await c.play(v);
    const own = c.name.startsWith("own photo") || !!process.env.REAL, heard = (await v.said()).filter((w) => !own || ![SLOW, onItsWay(true)].includes(w)); // a busy Mac makes the pretend GIMP slow, and real computers are far away
    const said = heard.filter((w, i, all) => !w.startsWith("Hold on.") && !([DRAG, TAP, PRESS, NONE].some((o) => w.startsWith(o)) && !c.says.some((s) => w.startsWith(s))) && !all[i + 1]?.startsWith(w) && !(late && [LATE, HERE].some((l) => w.startsWith(l))) && !(w.startsWith(SLOW) && all.slice(0, i).some((o) => o.startsWith(LOST)))); // words that grow longer count once, and after a break any line may be slow
    const says: string[] = []; for (const w of c.says) if (w[0] !== "?") says.push(w); else if (said[says.length]?.startsWith(w.slice(1))) says.push(w.slice(1)); // "?": only a slow Mac hears it
    const odd = [...Array(Math.max(said.length, says.length)).keys()].find((i) => !says[i] || !said[i]?.startsWith(says[i])); // where it first differs
    if (odd !== undefined) throw new Error(`\n   expected: … ${says.slice(Math.max(0, odd - 1), odd + 3).join(" / ")}\n   heard:    … ${said.slice(Math.max(0, odd - 1), odd + 3).join(" / ")}`);
    if (c.dots) { if (c.says.at(-1) === END) await v.press("See everyone"); const dots = c.says.at(-1) === END ? await page.locator(".sea .mine").count() : c.dots; if (dots !== c.dots) throw new Error(`${dots} dots of their own on the wall, not ${c.dots}`); }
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
await Bun.file(LARGE).delete();
process.exit();
