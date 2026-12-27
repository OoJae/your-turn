// The visitor's own cloud computer. It connects out of sight and can't be touched until its screen matches the film.
import RFB from "@novnc/novnc";
import { difference, SAME, type Pixels } from "./compare";
import { countdown } from "./line";

const STILL = 6000; // ms without any news: a wrong picture stays wrong
// Picture quality, 0 to 9. A click redraws the whole photo: about 500 KB at 9, 230 at 8 and 120 at 6. At 6 a dot is off by 4 of 255 steps on average.
const FINE = 8, LIGHT = 6, SLOW = 1500; // light for a line that needs longer than SLOW ms for the first picture
const THINK = 1500; // ms the real program may take to show its answer to a click or a key
const EDGE = [719 >> 8, 719 & 255]; // the screen's lowest line
const SILENCE = 10_000; // ms without a word after we asked for one: the line is dead
const SHIFT = 0xffe1, CONTROL = 0xffe3, KEYS = { enter: 0xff0d, tab: 0xff09, esc: 0xff1b, home: 0xff50, ctrl: CONTROL, shift: SHIFT, up: 0xff52, down: 0xff54, delete: 0xffff }; // the names that VNC has for them
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Whether anything has arrived yet. Until then the screen is all black. */
const drawn = (p?: Pixels) => !!p?.data.some((v, k) => k % 4 !== 3 && v);

export class Live {
  private rfb?: RFB; private line?: WebSocket;
  private closed = false; private quality = FINE;
  private heard = 0; private known = 0; // when the computer last sent anything, and up to when we know what happened on it
  private asked: { dot: number; at: number }[] = []; private dot = 0; // our questions without an answer yet, oldest first
  /** How much of the computer's screen has come down the line. */
  bytes = 0;
  onend = () => {};
  constructor(private host: HTMLElement) {}

  /** Resolves once the live screen looks the same as `film()`. Knocks again if the computer isn't listening yet. Gives up early on a wrong picture that stands still, and later on a slow line that keeps sending. */
  async open(address: string, film: () => Pixels | undefined, limitMs = 20_000) {
    const from = performance.now(); let wrong = false, closest = 1, last = -1, since = 0;
    const on = () => { const now = performance.now(); return !this.closed && !wrong && now - from < (now - this.heard < STILL ? 2 : 1) * limitMs; };
    while (on()) {
      if (await this.connect(address)) {
        const opened = performance.now();
        while (this.rfb && on()) {
          const now = this.pixels(), want = film();
          if (now && want) {
            const d = difference(want, now);
            if (d <= SAME) { if (performance.now() - opened > SLOW) this.rfb.qualityLevel = this.quality = LIGHT; return; } // light only from here on: the check needs a fine one
            closest = Math.min(closest, d);
            if (d !== last || !drawn(now)) { last = d; since = performance.now(); } else if (performance.now() - since > STILL) wrong = true;
          }
          await wait(100);
        }
      }
      await wait(400);
    }
    this.close();
    throw new Error(closest < 1 ? `the live screen doesn't match the film (${(closest * 100).toFixed(1)}% differs)` : "the live screen didn't open");
  }

  private connect(address: string) {
    this.asked = [];
    return new Promise<boolean>((done) => {
      this.host.replaceChildren();
      const line = this.line = new WebSocket(address), rfb = new RFB(this.host, line);
      const silence = countdown(() => { rfb.disconnect(); done(false); }); silence.start(); // a knock can hang for half a minute on a bad line
      line.addEventListener("message", (e) => { if (this.rfb !== rfb) silence.start(); if (this.line === line) this.hear(new Uint8Array(e.data)); });
      rfb.viewOnly = true; rfb.scaleViewport = true; rfb.background = "transparent"; rfb.qualityLevel = this.quality; rfb.compressionLevel = 2;
      rfb.addEventListener("connect", () => { silence.stop(); this.rfb = rfb; done(true); });
      rfb.addEventListener("disconnect", () => { silence.stop(); const was = this.rfb === rfb; if (was) this.rfb = undefined; done(false); if (was && !this.closed) this.onend(); });
    });
  }

  /** To a computer that somebody uses already, only to watch. */
  async watch(address: string, limitMs = 10_000) {
    for (const until = performance.now() + limitMs; performance.now() < until && !this.closed; await wait(500))
      if (await this.connect(address)) for (let i = 0; i < 40 && this.rfb; i++) { if (drawn(this.pixels())) return true; await wait(100); }
    return false;
  }
  /** After a dropped connection: back to the same computer, with everything the visitor did still on it. */
  async rejoin(address: string) { const there = await this.watch(address); if (there) this.handOver(); return there; }

  /** From here on the visitor's mouse goes to the real program, and so do the keys once they clicked it. Not before: it takes every key, Tab too, so nobody could reach the page's buttons. */
  handOver() { if (this.rfb) this.rfb.viewOnly = false; }
  /** Whether there is a line to the computer. */
  get up() { return !!this.rfb; }
  /** What the visitor sees right now. noVNC's own getImageData() is a moment ahead of that. */
  pixels(): Pixels | undefined { const c = this.rfb && this.host.querySelector("canvas"); return c && c.width > 1 && c.height > 1 ? c.getContext("2d")!.getImageData(0, 0, c.width, c.height) : undefined; }
  /** A question: asks for one dot of the screen's bottom edge, each time another. The computer always sends it, and last of all: its news goes out in order, and each picture from top to bottom. */
  knock() {
    if (!this.rfb || this.line?.readyState !== 1) return;
    this.dot = (this.dot + 2) % 200; this.asked.push({ dot: this.dot, at: performance.now() });
    this.line.send(new Uint8Array([3, 0, 0, this.dot, ...EDGE, 0, 1, 0, 1])); // x, y, width and height, two bytes each. The answer names the dot in the same way.
  }
  private hear(b: Uint8Array) {
    this.heard = performance.now(); this.bytes += b.length;
    if (this.asked.length) for (let i = 7; i < b.length; i++) {
      if (b[i] !== 1 || b[i - 2] !== 1 || b[i - 1] || b[i - 3] || b[i - 4] !== EDGE[1] || b[i - 5] !== EDGE[0] || b[i - 7]) continue;
      const n = this.asked.findIndex((q) => q.dot === b[i - 6]); if (n < 0) continue;
      const { at } = this.asked.splice(0, n + 1).pop()!; setTimeout(() => { this.known = Math.max(this.known, at); }, 300); // noVNC draws a picture a moment after it arrived
    }
  }
  /** Whether the picture shows all that the computer made of something we did at `moment`. What isn't there by then isn't coming, however much else is moving. */
  settled(moment: number) {
    const then = moment + THINK, now = performance.now(), last = this.asked.at(-1)?.at ?? -Infinity;
    if (this.known >= then) return true;
    if (now >= then && (last < then || now - last > 3000)) this.knock(); // once more after a while, in case we missed the answer
    return false;
  }
  /** Whether the picture shows what the computer looked like at `moment`. */
  shows(moment: number) { return this.settled(moment - THINK); }
  /** For how many ms the computer has owed us an answer. */
  get late() { return this.asked.length ? performance.now() - this.asked[0].at : 0; }
  /** The line is dead without saying so. */
  get dead() { return this.asked.length > 0 && performance.now() - Math.max(this.asked[0].at, this.heard) > SILENCE; }
  /** Ends a dead line, and `onend` finds the way back. */
  hangUp() { this.asked = []; this.rfb?.disconnect(); }
  /** A click by the page itself, for visitors who can't use a mouse. */
  click(spot: readonly [number, number]) { for (const down of [false, true, false]) this.mouse(spot, down); }
  /** The mouse of somebody else: the page itself, or a friend who may click. */
  mouse([x, y]: readonly [number, number], down: boolean) { if (this.line?.readyState === 1) this.line.send(new Uint8Array([5, Number(down), x >> 8, x & 255, y >> 8, y & 255])); }
  control(letter: "z" | "y" | "b") {
    if (!this.rfb) return;
    this.knock();
    this.rfb.sendKey(CONTROL, "ControlLeft", true); this.rfb.sendKey(letter.charCodeAt(0), `Key${letter.toUpperCase()}`); this.rfb.sendKey(CONTROL, "ControlLeft", false);
  }
  key(name: keyof typeof KEYS, control = false) { for (const down of [true, false]) { if (control) this.rfb?.sendKey(CONTROL, null, down); if (down) this.rfb?.sendKey(KEYS[name], null); } }
  /** Some at once, as the lessons write them: "ctrl+a". */
  keys(names: string) {
    const all = names.split("+").map((n) => KEYS[n as keyof typeof KEYS] ?? (/^f\d+$/i.test(n) ? 0xffbd + Number(n.slice(1)) : n.charCodeAt(0)));
    this.knock(); for (const k of all) this.rfb?.sendKey(k, null, true); for (const k of all.reverse()) this.rfb?.sendKey(k, null, false);
  }
  /** Types a text, as if somebody did it on the computer's own keyboard. That one learns letters like ø only when they are first used, so they have to be used once before. */
  type(text: string) {
    for (const c of text.normalize("NFC")) {
      const n = c.codePointAt(0)!, large = c !== c.toLowerCase();
      if (large) this.rfb?.sendKey(SHIFT, null, true);
      this.rfb?.sendKey(n < 256 ? n : 0x1000000 + n, null);
      if (large) this.rfb?.sendKey(SHIFT, null, false);
    }
  }
  close() { this.closed = true; this.rfb?.disconnect(); this.rfb = undefined; }
}
