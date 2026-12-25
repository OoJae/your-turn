// One pretend visitor for the crowd tests. It talks to Convex the way the page does (src/live/desk.ts), step by step, and notes when things happened.
import { ConvexClient } from "convex/browser";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import type { Colour } from "../lessons/old-photo";

export type Mark = { x: number; y: number; colour: Colour };
export class Visitor {
  client: ConvexClient; browser = `crowd-${crypto.randomUUID()}`; turn?: Id<"turns">; line: string[] = []; address?: string; number?: number; tries = 0; why?: string;
  states: string[] = []; at: Record<string, number> = {}; updates = 0; calls = 0; errors: string[] = []; private brought = 0;
  constructor(private url: string, public contest = false) { this.client = new ConvexClient(url, { unsavedChangesWarning: false }); }
  /** Opens the line first, so that connecting isn't part of the crowd's timing. Says how many ms one trip to Convex and back takes. */
  async connect() {
    this.client.onUpdate(api.answers.house, {}, (h) => { this.updates++; this.line = h?.line ?? []; });
    await this.client.query(api.answers.house, {}); await fetch(`${this.url}/version`);
    const from = performance.now(); await fetch(`${this.url}/version`); return performance.now() - from;
  }
  async ask() {
    this.at.begin = performance.now(); this.calls++;
    const r = await this.client.mutation(api.admission.ask, { browser: this.browser, lesson: "old-photo", contest: this.contest }).catch((e: Error) => { this.errors.push(e.message); return { turn: undefined, why: "error" }; });
    this.why = r.why;
    if (!r.turn) return;
    this.turn = r.turn;
    const me = { turn: r.turn, browser: this.browser };
    this.client.onUpdate(api.inside.mine, me, (t) => {
      if (!t) return;
      this.updates++; this.why = t.why; this.number = t.number; this.address = t.address; this.tries = t.tries;
      if (this.states.at(-1) !== t.state) { this.states.push(t.state); this.at[t.state] ??= performance.now(); }
      if (t.state === "asked" && this.brought === t.tries) { this.brought++; this.calls++; this.client.action(api.daytona.bring, me).catch((e: Error) => { this.errors.push(e.message); }); }
    });
  }
  get state() { return this.states.at(-1) ?? this.why ?? "?"; }
  /** Where this visitor stands in line, as every page is told. 0: not in it. */
  get place() { return this.line.indexOf(this.turn!) + 1; }
  private say<T>(what: Promise<T>) { this.calls++; return what.then(() => {}, (e: Error) => { this.errors.push(e.message); }); }
  still(marks: Mark[] = [], step = "click") { return this.say(this.client.mutation(api.inside.still, { turn: this.turn!, browser: this.browser, step, active: true, marks })); }
  bad() { return this.say(this.client.mutation(api.claim.bad, { turn: this.turn!, browser: this.browser })); }
  /** The same signal a closing page sends. */
  leave() { return this.say(fetch(`${this.url.replace(/\.cloud$/, ".site")}/leave`, { method: "POST", body: JSON.stringify({ turn: this.turn, browser: this.browser }) }).then((r) => { if (!r.ok) throw new Error(`leaving was answered with ${r.status}`); })); }
}
