// Plays a whole crowd, each visitor on a computer of their own. real-crowd.ts sends it to a helper computer in the US, so our own internet
// connection doesn't count. Like any visitor's browser it knows Convex's public address and nothing else, least of all our Daytona key.
// Usage: node real-visitors.mjs <Convex address> <the film's last picture, .png> <visitors> <how many vanish without a word> <where to write>
import { readFileSync, writeFileSync } from "node:fs";
import { PNG } from "pngjs";
import { JACKET, onPhoto, PHOTO as P, SAIL, sailColour, type Colour, type Spot } from "../lessons/old-photo";
import { connect, type View } from "../spike/vnc";
import { colourAt, difference, SAME, type Pixels } from "../src/live/compare";
import { Visitor } from "./visitor";

const [, , url, picture, many, vanishing, out] = process.argv;
const KNOCK = 6000, PATIENCE = 20_000, BEAT = 12_000; // the page's own limits: src/live/live.ts and src/player/Player.tsx
const LATE = 30_000; // the test has failed long before that, and meanwhile everybody else's computer costs credit
const WATCH = 15_000; // a bad screen server once cut people off after nine seconds
const PHOTO = [P.x, P.y, P.x + P.w, P.y + P.h], ENOUGH = ((PHOTO[2] - PHOTO[0]) * (PHOTO[3] - PHOTO[1])) / 3; // a third of the photo must really look different
const { data, width, height } = PNG.sync.read(readFileSync(picture)), film: Pixels = { data: new Uint8ClampedArray(data), width, height };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { console.error("gave up after two minutes"); process.exit(3); }, 120_000).unref();

export type Row = {
  who: number; kind: "sail" | "jacket" | "vanishes"; browser: string; number?: number; computers: number; knocks: number; refusal?: string;
  letInMs?: number; readyMs?: number; openMs?: number; seenMs?: number; differs?: number; answersMs: number[]; colours: Colour[];
  slowestPingMs?: number; watchedMs?: number; lastAnswerMs?: number; calls: number; updates: number; errors: string[]; failed?: string;
};
class Guest {
  v = new Visitor(url); view?: View; picture?: Pixels; failed?: string; private beat?: NodeJS.Timeout;
  did: Pick<Row, "knocks" | "refusal" | "openMs" | "seenMs" | "differs" | "answersMs" | "colours" | "slowestPingMs" | "watchedMs" | "lastAnswerMs"> = { knocks: 0, answersMs: [], colours: [] };
  constructor(public who: number, public kind: Row["kind"]) {}
  private since = (when = performance.now()) => Math.round(when - this.v.at.begin);

  /** From asking to seeing the live screen. Like the page: knock for 20 s, then say this computer is bad and get another, three at most. */
  async arrive() {
    this.beat = setInterval(() => { if (this.v.turn && this.v.state !== "over") void this.v.still([], "film"); }, BEAT);
    await this.v.ask();
    for (let tried: string | undefined; this.v.turn && this.v.state !== "over";) {
      const { address } = this.v;
      if (!address || address === tried) { if (this.since() > LATE) break; await sleep(5); continue; }
      tried = address;
      if (await this.open(address)) return;
      await this.v.bad();
    }
    throw new Error(`no computer: ${this.v.why ?? this.v.state}`);
  }
  private async open(address: string) {
    for (const end = performance.now() + PATIENCE; performance.now() < end && this.since() < LATE; await sleep(400)) try {
      this.did.knocks++;
      this.view = await connect(address, KNOCK, process.env.ORIGIN);
      this.did.openMs = this.since();
      await this.view.picture();
      this.did.seenMs = this.since();
      return true;
    } catch (e) { this.did.refusal = (e as Error).message; this.view?.close(); }
    return false;
  }
  /** The page lets nobody touch a computer before its screen matches the film. This is the page's own rule. */
  async match() {
    for (const end = performance.now() + 10_000; ; await sleep(200)) {
      this.picture = await this.view!.exact();
      this.did.differs = difference(film, this.picture);
      if (this.did.differs <= SAME) return;
      if (performance.now() > end) throw new Error(`the live screen doesn't match the film (${(this.did.differs * 100).toFixed(1)}% differs)`);
    }
  }
  async click([x, y]: Spot) {
    const view = this.view!;
    await view.picture();
    view.pointer(0, x, y); await sleep(200); // like a hand: arrive, press, let go 80 ms later. The clock starts at the press.
    this.did.answersMs.push(await view.answer(() => { view.pointer(1, x, y); setTimeout(() => view.pointer(0, x, y), 80); }, ENOUGH, 5000, PHOTO));
    await sleep(700); view.pointer(0, 640, 100); await sleep(300); // the hand goes away, or it would be in the picture
    this.picture = await view.exact();
    const colour = sailColour(colourAt(this.picture, SAIL)) ?? "other", [u, v] = onPhoto([x, y])!;
    this.did.colours.push(colour);
    await this.v.still([{ x: u, y: v, colour }]);
  }
  /** Keeps looking until this live screen has been open for 15 s. */
  async watch() {
    let slowest = 0;
    while (this.since() < this.did.openMs! + WATCH) { slowest = Math.max(slowest, await this.view!.ping()); await sleep(500); }
    this.did.slowestPingMs = Math.round(slowest); this.did.watchedMs = this.since() - this.did.openMs!;
  }
  /** Closes the page, then keeps knocking on the old live screen: its last answer tells when the computer was really gone. */
  async leave() {
    clearInterval(this.beat);
    if (!this.v.turn) return;
    const from = performance.now(), told = this.v.leave();
    if (this.view && !this.failed && !process.env.ORIGIN) try { // a pretend screen can't be wiped, so there it says nothing
      for (this.did.lastAnswerMs = 0; this.did.lastAnswerMs < 20_000; await sleep(50)) { await this.view.ping(1500); this.did.lastAnswerMs = Math.round(performance.now() - from); }
    } catch { /* it's gone, as it should be */ }
    await told;
    for (const end = Date.now() + 10_000; this.v.state !== "over" && Date.now() < end;) await sleep(50);
  }
  /** A laptop is closed, or the signal is lost: no goodbye. Convex has to notice by itself. */
  async vanish() { clearInterval(this.beat); this.view?.close(); await this.v.client.close(); }

  get row(): Row {
    const { v } = this, at = (state: string) => (v.at[state] ? this.since(v.at[state]) : undefined);
    return { who: this.who, kind: this.kind, browser: v.browser, number: v.number, computers: v.tries, letInMs: at("asked"), readyMs: at("ready"), ...this.did, calls: v.calls, updates: v.updates, errors: v.errors, failed: this.failed };
  }
}

const guests = Array.from({ length: Number(many) }, (_, i) => new Guest(i + 1, i < Number(vanishing) ? "vanishes" : (i - Number(vanishing)) % 4 === 3 ? "jacket" : "sail"));
const each = (who: Guest[], what: (g: Guest) => Promise<unknown>) => Promise.all(who.filter((g) => !g.failed).map((g) => what(g).catch((e: Error) => { g.failed = e.message; })));
const trips = await Promise.all(guests.map((g) => g.v.connect())), staying = guests.filter((g) => g.kind !== "vanishes"), began = Date.now();

// Everybody waits for the slowest between these steps, so that one visitor's work here never makes another one look slow.
await each(guests, (g) => g.arrive());
await each(guests, (g) => g.match());
await Promise.all(guests.filter((g) => g.kind === "vanishes").map((g) => g.vanish()));
await each(staying, (g) => g.click(g.kind === "jacket" ? JACKET : SAIL));
const shots = guests.map((g) => g.picture);
await each(staying.filter((g) => g.kind === "jacket"), (g) => g.click(SAIL));
await each(staying, (g) => g.watch());
await Promise.all(staying.map((g) => g.leave())); // the failed ones too: nobody may keep a computer
await Promise.all(staying.map((g) => g.v.client.close()));

/** All their screens on one sheet, as they were after the first click. */
const COLUMNS = 5, W = width / 4, H = height / 4, GAP = 8, lines = Math.ceil(shots.length / COLUMNS), sheet = new PNG({ width: COLUMNS * (W + GAP) + GAP, height: lines * (H + GAP) + GAP });
sheet.data.fill(255);
for (const [i, shot] of shots.entries()) for (let y = 0; shot && y < H; y++) for (let x = 0; x < W; x++) {
  const to = ((GAP + Math.floor(i / COLUMNS) * (H + GAP) + y) * sheet.width + GAP + (i % COLUMNS) * (W + GAP) + x) * 4;
  for (let c = 0; c < 3; c++) { let sum = 0; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) sum += shot.data[((y * 4 + v) * width + x * 4 + u) * 4 + c]; sheet.data[to + c] = sum / 16; }
}
writeFileSync(`${out}.png`, PNG.sync.write(sheet));
writeFileSync(`${out}.json`, JSON.stringify({ began, trips: trips.map(Math.round), rows: guests.map((g) => g.row) }));
console.log("done");
process.exit();
