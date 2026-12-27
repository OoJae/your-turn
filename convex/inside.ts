// What a page may see and say about its own turn.
import { v } from "convex/values";
import { COUNTED } from "../lessons/shelf";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation, query, type QueryCtx } from "./_generated/server";
import { refresh } from "./answers";
import { EXTRA, hold, LONGEST, MARGIN, RATE } from "./budget";
import { close } from "./claim";
import { count } from "./visits";
import { colour, whose } from "./schema";

const MARKS = 40; // clicks one turn may add to everyone's sea
const OUTSIDE = new Set(["film", "waiting", "recording"]); // where a visitor may be while their computer is still out of sight
/** Only the browser that asked for a turn may see or use it. */
export async function own(ctx: Pick<QueryCtx, "db">, { turn, browser }: { turn: Id<"turns">; browser: string }) {
  const t = await ctx.db.get("turns", turn);
  return t && t.browser === browser ? t : null;
}

export const mine = query({
  args: whose,
  handler: async (ctx, args) => {
    const t = await own(ctx, args);
    if (!t) return null;
    const { state, why, tries, number, address, endsAt, daytona, startedAt, readyAt } = t;
    return { state, why, tries, number, address, endsAt, took: readyAt && startedAt && readyAt - startedAt, pretend: !!daytona?.startsWith("pretend") };
  },
});

/** The page's one regular message: still here, this far along, and these clicks since last time. */
export const still = mutation({
  args: { ...whose, step: v.string(), active: v.boolean(), marks: v.array(v.object({ x: v.number(), y: v.number(), colour })) },
  handler: async (ctx, { step, active, marks, ...who }) => {
    const t = await own(ctx, who), now = Date.now();
    const pulse = t && t.state !== "over" && (await ctx.db.query("pulses").withIndex("by_turn", (q) => q.eq("turn", t._id)).unique());
    if (!t || !pulse) return;
    if (t.state === "ready" && !t.counted && !OUTSIDE.has(step)) { await count(ctx, t); await ctx.db.patch("turns", t._id, { counted: true }); } // now they are in it, and one of today's turns is used
    const fresh = t.state === "ready" ? marks.filter((m) => COUNTED.has(m.colour)).slice(0, MARKS - pulse.marks) : [], within = (n: number, most: number) => Math.round(Math.min(most, Math.max(0, n))) || 0; // 0 also for "not a number"
    for (const m of fresh) await ctx.db.insert("answers", { turn: t._id, colour: m.colour, x: within(m.x, 1279), y: within(m.y, 719), at: ctx.db.vars.commitTs });
    await ctx.db.patch("pulses", pulse._id, { at: now, step: step.slice(0, 20), marks: pulse.marks + fresh.length });
    if (fresh.length) await refresh(ctx);
    // A turn grows while the visitor is busy and nobody waits.
    if (!active || t.state !== "ready" || t.endsAt! <= now || t.endsAt! - now > 30_000 || t.endsAt! + EXTRA * 1000 - t.readyAt! > LONGEST * 1000) return;
    if (await ctx.db.query("turns").withIndex("by_state", (q) => q.eq("state", "line")).first()) return;
    if (!(await hold(ctx, [t.pot!], EXTRA * RATE, now))) return;
    const endsAt = t.endsAt! + EXTRA * 1000;
    await ctx.db.patch("turns", t._id, { endsAt, held: t.held + EXTRA * RATE });
    await ctx.scheduler.runAfter(0, internal.daytona.longer, { id: t.daytona!, seconds: Math.ceil((endsAt - now) / 1000) + MARGIN });
  },
});

export const leave = mutation({ args: whose, handler: async (ctx, args) => { if (await own(ctx, args)) await close(ctx, args.turn, "left"); } });
/** The same, from a page that is closing (see http.ts). */
export const gone = internalMutation({ args: { turn: v.string(), browser: v.string() }, handler: async (ctx, { turn, browser }) => {
  const id = ctx.db.normalizeId("turns", turn);
  if (id && (await own(ctx, { turn: id, browser }))) await close(ctx, id, "left");
} });
