// The page's line to whoever hands out the computers: Convex, or a small stand-in on this Mac while there is no Convex address.
import { ConvexClient } from "convex/browser";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type { Colour } from "../../lessons/old-photo";
import { Line } from "./line";

export type Why = "left" | "time" | "gone" | "spent" | "hour" | "tries" | "used" | "busy" | "closed" | "again" | "blind"; // "gone": for good. "blind" is the page's own: it can't see pictures in this browser
/** `took`: ms until the computer was up. `left`: turns that this visitor still has today, after this one. */
export type Turn = { id?: string; state: "line" | "asked" | "starting" | "ready" | "over"; why?: Why; tries: number; number?: number; address?: string; endsAt?: number; took?: number; left?: number; pretend: boolean };
export type Mark = { x: number; y: number; colour: Colour | Counted | (string & {}) };
/** What isn't a click on the photo. "photo": the visitor brought back a photo of their own. "together", "apart": the button they pressed first in the lesson with the list. "poster": one more boat in the fleet. */
export type Counted = "photo" | "together" | "apart" | "poster";
/** Where somebody can be stuck. In the photo lesson, with "own" at the click in a photo of their own, in the lesson with the list, and in the one with the sail. */
export type Snag = "click" | "drag" | "ok" | "undo" | "own" | "choose" | "arrow" | "letter" | "sort" | "lower" | "pull" | "raise" | `${string}:${string}`; // the last kind: a screen of a lesson from lessons/shelf.ts
export type House = { inside: number; computers: number; left: { everyone: number; contest: number }; line: string[] }; // `line`: the turns that wait, in order
export type Clicks = { dots: number[]; boats?: number[]; totals: Record<Colour, number> & Partial<Record<Counted, number>>; counts?: Record<string, number> }; // each dot and each boat packed into one number (see Sea.tsx)
export type Manual = { lines: { step: string; says: string; url: string }[]; readAt: number };
export type Noted = { before: number; noted: boolean }; // `before`: how many others were stuck there. `noted`: Sentry hears of it
export interface Desk {
  /** How many updates it has brought so far. */
  news: number;
  /** What this page says about its own turn, if it has one. */
  readonly me?: { turn: Id<"turns">; browser: string };
  /** Asks for the computer that belongs to this film. From then on `changed` is told everything that happens to the turn. */
  ask(film: string, changed: (t: Turn) => void): void;
  /** This computer's screen doesn't match the film. Wipe it and try another. */
  bad(): void;
  still(step: string, active: boolean, marks: Mark[]): void;
  leave(): void;
  /** How full it is, and what everyone clicked. Both tell the news until they are stopped. */
  house(changed: (h: House | null) => void): () => void;
  sea(changed: (c: Clicks | null) => void): () => void;
  /** What the programs' own manuals say about the teachers' steps, if anybody has looked it up. */
  manual(): Promise<Manual | null>;
  /** The visitor asks for help. Nothing comes back if they have no turn, or if the line is down. */
  stuck(step: Snag, phone: boolean, recording: boolean): Promise<Noted | null>;
  /** The page itself broke. */
  broke(what: string, where: string): void;
}
const over = (why: Why): Turn => ({ state: "over", why, tries: 0, pretend: false });
export const contest = new URLSearchParams(location.search).get("from") === "buildbreak";

/** A random name for this browser, so that only it can use the computer it asked for. It says nothing about the visitor. */
function browserName() {
  try { return (localStorage.browser ??= crypto.randomUUID()) as string; } catch { return crypto.randomUUID(); }
}

const today = () => String(Math.floor(Date.now() / 86_400_000)), USED = contest ? "used, contest" : "used"; // Convex counts the day from midnight UTC as well
/** Whether this browser had all of its turns today, as far as it remembers. Only so that the film doesn't promise a computer: Convex decides. */
export function usedUp(is?: boolean) {
  try { if (is) localStorage[USED] = today(); else if (is === false) localStorage.removeItem(USED); return localStorage[USED] === today(); } catch { return false; }
}

class ConvexDesk implements Desk {
  news = 0; private browser = browserName(); private turn?: Id<"turns">; private stop = () => {}; private asked = 0;
  constructor(private client: ConvexClient) {}
  get me() { return this.turn && { turn: this.turn, browser: this.browser }; }
  ask(film: string, changed: (t: Turn) => void) {
    this.leave();
    const mine = this.asked;
    this.client.mutation(api.admission.ask, { browser: this.browser, lesson: film, contest }).then(({ turn, why, left, now }) => {
      if (mine !== this.asked) { if (turn) void this.client.mutation(api.inside.leave, { turn, browser: this.browser }); return; }
      if (!turn) return changed({ ...over((why ?? "busy") as Why), ...(why === "used" && { left: 0 }) });
      const me = { turn, browser: this.browser }, ahead = now - Date.now(); // their clock may be minutes off ours
      let state = "", brought = -1;
      // If the line broke, nobody knows whether this arrived. Convex starts one computer, however often it is asked.
      const bring = () => void this.client.action(api.daytona.bring, me).catch(() => setTimeout(() => { if (mine === this.asked && state === "asked") bring(); }, 1000));
      this.turn = turn;
      this.stop = this.client.onUpdate(api.inside.mine, me, (t) => {
        if (!t) return changed(over("left"));
        state = t.state; this.news++;
        if (state === "asked" && brought < t.tries) { brought = t.tries; bring(); }
        changed({ ...t, id: turn, left, why: t.why as Why | undefined, endsAt: t.endsAt && t.endsAt - ahead });
      });
    }, () => { if (mine === this.asked) changed(over("busy")); });
  }
  bad() { if (this.turn) void this.client.mutation(api.claim.bad, { turn: this.turn, browser: this.browser }); }
  still(step: string, active: boolean, marks: Mark[]) { if (this.turn) void this.client.mutation(api.inside.still, { turn: this.turn, browser: this.browser, step, active, marks }).catch(() => {}); }
  leave() {
    this.asked++; this.stop(); this.stop = () => {};
    if (this.turn) wave({ turn: this.turn, browser: this.browser });
    this.turn = undefined;
  }
  house(changed: (h: House | null) => void) { return this.client.onUpdate(api.answers.house, {}, (h) => { this.news++; changed(h); }); }
  sea(changed: (c: Clicks | null) => void) { return this.client.onUpdate(api.answers.sea, {}, (c) => { this.news++; changed(c); }); }
  manual() { return this.client.query(api.firecrawl.manual, {}).catch(() => null); }
  async stuck(step: Snag, phone: boolean, recording: boolean) { return this.turn ? this.client.mutation(api.sentry.stuck, { turn: this.turn, browser: this.browser, step, phone, recording }).catch((e: Error) => { console.warn(e.message); return null; }) : null; }
  broke(what: string, where: string) { void this.client.mutation(api.sentry.broke, { what, where }).catch(() => {}); }
}

/** dev/server.ts. It knows no line and no money, and only this page’s own clicks. */
class StandIn implements Desk {
  news = 0; private asked = 0; private id?: string; private tries = 0; private changed: (t: Turn) => void = () => {}; private marks: Mark[] = []; private seen: (c: Clicks) => void = () => {};
  ask(_: string, changed: (t: Turn) => void) { this.leave(); this.tries = 0; this.changed = changed; void this.bring(); }
  private async bring() {
    const mine = this.asked, tries = ++this.tries;
    if (tries > 3) return this.changed(over("tries"));
    this.changed({ state: "starting", tries, pretend: false });
    const r = await fetch(`/api/turns${location.search}`, { method: "POST" }).then((r) => (r.ok ? r.json() : undefined), () => undefined);
    if (mine !== this.asked) return r && navigator.sendBeacon(`/api/turns/${r.id}/end`);
    if (!r) return setTimeout(() => { if (mine === this.asked) void this.bring(); }, 2000 * tries);
    this.id = r.id;
    this.changed({ state: "ready", tries, number: r.number, address: r.address, endsAt: r.endsAt, pretend: r.id.startsWith("pretend") });
  }
  private end() { if (this.id) navigator.sendBeacon(`/api/turns/${this.id}/end`); this.id = undefined; }
  bad() { this.end(); void this.bring(); }
  still(_: string, __: boolean, marks: Mark[]) {
    this.marks.push(...marks);
    const totals = { pink: 0, white: 0, green: 0, other: 0, photo: 0, together: 0, apart: 0, poster: 0 }; const counts: Record<string, number> = {}; for (const m of this.marks) if (m.colour in totals) totals[m.colour as keyof typeof totals]++; else counts[m.colour] = (counts[m.colour] ?? 0) + 1;
    this.seen({ dots: [], totals, counts });
  }
  leave() { this.asked++; this.end(); }
  house() { return () => {}; }
  manual() { return Promise.resolve(null); }
  stuck() { return Promise.resolve(null); }
  broke() {}
  sea(changed: (c: Clicks | null) => void) { this.seen = changed; this.still("", false, []); return () => { this.seen = () => {}; }; }
}
const url = import.meta.env.VITE_CONVEX_URL as string | undefined;
export const convex = url ? new ConvexClient(url, { unsavedChangesWarning: false, webSocketConstructor: Line as unknown as typeof WebSocket }) : undefined;
/** The last word of a page that may be closing (convex/http.ts). */
export const wave = (bye: { turn: string; browser: string } | { bye: string }) => void navigator.sendBeacon(`${url!.replace(/\.cloud$/, ".site")}/leave`, JSON.stringify(bye));
export const desk: Desk = convex ? new ConvexDesk(convex) : new StandIn();
