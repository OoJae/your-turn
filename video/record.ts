// Films real visits for the demo video: a hidden Chrome plays a visitor on the finished page, in twice the usual sharpness, with a big mouse pointer that everyone can see.
// It keeps the pictures as they came, and notes when the teacher spoke, when the visitor clicked, and where the computer's screen was.
// Usage: PAGE=http://localhost:5185/ [REAL=1] bun video/record.ts <scene>     writes video/takes/<scene>.mp4 and .json
import { mkdir, rm } from "node:fs/promises";
import { chromium, type BrowserContext, type CDPSession, type Page } from "playwright-core";
import { PAGE, prepare } from "../dev/hidden";
import type { Spot } from "../lessons/old-photo";

const out = `${import.meta.dirname}/takes`, wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Runs in the page: the pointer, and a note of every sentence and every press, in the clock that the pictures use. */
function notes({ pointer }: { pointer: boolean }) {
  const page = window as any, clock = () => performance.timeOrigin + performance.now(); page.log = [];
  const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { const { says } = this.dataset; if (says && page.last !== says) { page.last = says; page.log.push({ says, at: clock() }); } return play.call(this); };
  new MutationObserver(() => { const w = document.querySelector<HTMLElement>(".say")?.innerText.replace(/\s+/g, " ").trim(); if (w && page.shown !== w) { page.shown = w; page.log.push({ shows: w, at: clock() }); } }).observe(document, { childList: true, subtree: true, characterData: true });
  for (const kind of ["pointerdown", "pointerup"]) addEventListener(kind, (e: any) => page.log.push({ [kind === "pointerdown" ? "down" : "up"]: [e.clientX, e.clientY], at: clock() }), true);
  if (!pointer) return;
  addEventListener("DOMContentLoaded", () => {
    const p = document.createElement("div"); p.style.cssText = "position:fixed;left:0;top:0;width:52px;z-index:99999;pointer-events:none;translate:-200px 0;transform-origin:4px 3px;transition:scale .09s;filter:drop-shadow(0 4px 4px #0007)";
    p.innerHTML = '<svg viewBox="0 0 26 34" style="display:block;overflow:visible"><path d="M2 1.5v25l6.2-5.6 4.1 9.6 4.8-2-4.1-9.5h8.6z" fill="#fff" stroke="#2e1a10" stroke-width="2.2" stroke-linejoin="round"/></svg>';
    document.documentElement.append(p);
    document.addEventListener("pointermove", (e) => { p.style.translate = `${e.clientX - 4}px ${e.clientY - 3}px`; }, true); addEventListener("pointerdown", () => { p.style.scale = ".8"; }, true); addEventListener("pointerup", () => { p.style.scale = "1"; }, true);
  });
}

/** One browser window that is being filmed. */
export class Camera {
  private frames: { at: number; file: string }[] = []; private line!: CDPSession; private saves: Promise<unknown>[] = []; private mouse: Spot = [640, 700]; marks: { name: string; at: number }[] = [];
  private constructor(readonly page: Page, private name: string, readonly finger: boolean, private size: { width: number; height: number }) {}
  static async open(context: BrowserContext, name: string, finger = false) { const page = await context.newPage(); page.setDefaultTimeout(60_000); return new Camera(page, name, finger, page.viewportSize()!); }
  async roll() {
    const dir = `${out}/${this.name}`; await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
    this.line = await this.page.context().newCDPSession(this.page); let n = 0;
    this.line.on("Page.screencastFrame", ({ data, metadata, sessionId }) => { void this.line.send("Page.screencastFrameAck", { sessionId }).catch(() => {}); const file = `${dir}/${String(++n).padStart(5, "0")}.jpg`; this.frames.push({ at: metadata.timestamp! * 1000, file }); this.saves.push(Bun.write(file, Buffer.from(data, "base64"))); });
    await this.line.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 4000, maxHeight: 4000 });
  }
  mark(name: string) { this.marks.push({ name, at: Date.now() }); }
  /** Ends the take: one film with 30 pictures a second, and the notes, in seconds from its first picture. */
  async cut() {
    await wait(300); await this.line.send("Page.stopScreencast"); await Promise.all(this.saves); this.frames.sort((a, b) => a.at - b.at); // two of them may swap places on the way
    const log: any[] = await this.page.evaluate(() => (window as any).log), from = this.frames[0].at, till = Date.now(), at = (ms: number) => +((ms - from) / 1000).toFixed(3), box = async (s: string) => this.page.locator(s).first().boundingBox().catch(() => null);
    const list = `${out}/${this.name}.txt`; await Bun.write(list, this.frames.map((f, i) => `file '${f.file}'\nduration ${(Math.max(0.1, (this.frames[i + 1]?.at ?? till) - f.at) / 1000).toFixed(4)}`).join("\n") + `\nfile '${this.frames.at(-1)!.file}'\n`);
    const made = Bun.spawnSync(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-vf", "fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-g", "15", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", `${out}/${this.name}.mp4`]); if (made.exitCode) throw new Error(made.stderr.toString());
    await Bun.write(`${out}/${this.name}.json`, JSON.stringify({ size: this.size, seconds: at(till), from, gate: await box(".gate"), screen: await box(".screen"), log: log.map(({ at: a, ...rest }) => ({ at: at(a), ...rest })), marks: this.marks.map((m) => ({ at: at(m.at), name: m.name })) }, null, 1));
    const gaps = this.frames.slice(1).map((f, i) => f.at - this.frames[i].at).sort((a, b) => a - b); console.log(`${this.name}: ${at(till)} s, ${this.frames.length} pictures, half of them within ${Math.round(gaps[gaps.length >> 1])} ms, 9 of 10 within ${Math.round(gaps[Math.floor(gaps.length * 0.9)])} ms`);
    await rm(list); await rm(`${out}/${this.name}`, { recursive: true });
  }
  /** Where a dot of the cloud computer's screen lies in the window. */
  async place([x, y]: Spot): Promise<Spot> { const r = (await this.page.locator(".screen").boundingBox())!; return [r.x + (x / 1280) * r.width, r.y + (y / 720) * r.height]; }
  /** Moves the mouse as a person would: it sets off, hurries, and arrives gently, on a slight curve. */
  async glide(to: Spot, ms = 700) {
    const [a, b] = this.mouse, [c, d] = to, bow = Math.min(40, Math.hypot(c - a, d - b) * 0.08), from = performance.now();
    for (let k = 0; k < 1; ) { k = Math.min(1, (performance.now() - from) / ms); const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, s = Math.sin(e * Math.PI) * bow; await this.page.mouse.move(a + (c - a) * e, b + (d - b) * e - s); await wait(8); }
    this.mouse = to;
  }
  async press(ms = 90) { await this.page.mouse.down(); await wait(ms); await this.page.mouse.up(); }
  async click(spot: Spot, ms = 700) { if (this.finger) return this.page.touchscreen.tap(...(await this.place(spot))); await this.glide(await this.place(spot), ms); await wait(160); await this.press(); }
  async drag(from: Spot, to: Spot, ms = 1100) { await this.glide(await this.place(from), 600); await wait(150); await this.page.mouse.down(); await wait(120); await this.glide(await this.place(to), ms); await wait(150); await this.page.mouse.up(); }
  /** Brings the mouse onto a button, also if the buttons move meanwhile. */
  async over(name: string | RegExp, ms = 600) { const b = this.page.getByRole("button", { name }).first(); await b.waitFor(); for (let i = 0; i < 4; i++) { const r = (await b.boundingBox())!, to: Spot = [r.x + r.width / 2, r.y + r.height * 0.6]; if (i && Math.hypot(to[0] - this.mouse[0], to[1] - this.mouse[1]) < 4) return; await this.glide(to, i ? 200 : ms); await wait(120); } }
  async button(name: string | RegExp, ms = 600) { if (this.finger) return this.page.getByRole("button", { name }).first().tap(); await this.over(name, ms); await this.press(); }
  /** Waits until the teacher says it. */
  async hears(start: string, ms = 60_000) { await this.page.waitForFunction((s) => (window as any).log.some((l: any) => l.shows?.startsWith(s)), start, { timeout: ms }).catch(() => { throw new Error(`never heard "${start}"`); }); }
  /** Waits until the teacher is through with the last sentence. */
  async listens() { await this.page.waitForFunction(() => { const s = (window as any).spoken.at(-1); return s?.to && performance.now() - s.to > 250; }, undefined, { timeout: 30_000 }); }
}

export async function studio() {
  const browser = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required", "--force-device-scale-factor=2"] });
  const room = async (finger = false, size = finger ? { width: 390, height: 760 } : { width: 1280, height: 800 }) => {
    const context = await browser.newContext({ viewport: size, deviceScaleFactor: 2, // the browser itself draws at twice the size too, or the pictures come out small
      ...(finger ? { hasTouch: true, isMobile: true } : {}) });
    if (!process.env.REAL) await context.addInitScript(prepare, { lines: [""], rooms: [""], silent: 0, desk: process.env.DESK } as any); else await context.addInitScript(prepare, { lines: [""], rooms: [""], silent: 0 } as any);
    await context.addInitScript(notes, { pointer: !finger }); return context;
  };
  return { browser, room };
}
export { PAGE, wait };
