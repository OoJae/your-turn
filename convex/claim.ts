// Which computer is whose, from the moment a visitor is let in until the computer is wiped.
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, type MutationCtx } from "./_generated/server";
import { knock } from "./admission";
import { refresh } from "./answers";
import { MARGIN, RATE, TURN } from "./budget";
import { part } from "./friends";
import { own } from "./inside";
import { whose } from "./schema";
import { report } from "./sentry";

const TRIES = 3, SILENT = 45_000, STUCK = 60_000;

/** Gives the job of starting a computer to one caller, however often the page asks. */
export const start = internalMutation({
  args: whose,
  handler: async (ctx, args) => {
    const t = await own(ctx, args), now = Date.now();
    if (t?.state !== "asked") return null;
    await ctx.db.patch("turns", t._id, { state: "starting", changedAt: now, startedAt: now, tries: t.tries + 1 });
    return { snapshot: (await ctx.db.get("lessons", t.lesson))!.snapshot, key: `${t._id}-${t.tries + 1}`, seconds: TURN + MARGIN };
  },
});

/** The computer is up. False: nobody wants it any more, so whoever started it wipes it. */
export const arrived = internalMutation({
  args: { turn: v.id("turns"), daytona: v.string(), address: v.string() },
  handler: async (ctx, { turn, daytona, address }) => {
    const t = (await ctx.db.get("turns", turn))!, now = Date.now();
    if (t.state !== "starting") { await settle(ctx, t); return false; }
    await ctx.db.patch("turns", turn, { state: "ready", changedAt: now, readyAt: now, endsAt: now + TURN * 1000, daytona, address });
    return true;
  },
});

/** Daytona gave no computer. If one might be running anyway (not sure), its money stays spent. */
export const refused = internalMutation({
  args: { turn: v.id("turns"), sure: v.boolean() },
  handler: async (ctx, { turn, sure }) => {
    if (!sure) await ctx.db.patch("turns", turn, { held: 0 });
    const t = (await ctx.db.get("turns", turn))!;
    if (t.state === "starting") await again(ctx, t); else await settle(ctx, t);
    await report(ctx, "computer", "Daytona gave no computer", ["none"]);
  },
});

/** The computer came, but its screen is no use. */
export const bad = mutation({ args: whose, handler: async (ctx, args) => { const t = await own(ctx, args); if (t?.state !== "ready") return; await again(ctx, t); await report(ctx, "computer", "A screen didn't open, or didn't match the film", ["screen"]); } });

/** Looks in on a turn every half minute, and at its end. */
export const watch = internalMutation({
  args: { turn: v.id("turns") },
  handler: async (ctx, { turn }) => {
    const t = (await ctx.db.get("turns", turn))!, now = Date.now();
    if (t.state === "over") return;
    const pulse = await ctx.db.query("pulses").withIndex("by_turn", (q) => q.eq("turn", turn)).unique();
    if (now - (pulse?.at ?? 0) > SILENT) return close(ctx, turn, "left");
    if (t.state === "ready" && now >= t.endsAt!) return close(ctx, turn, "time");
    if ((t.state === "asked" || t.state === "starting") && now - t.changedAt > STUCK) return close(ctx, turn, "tries");
    await ctx.scheduler.runAt(Math.min(t.endsAt ?? Infinity, now + 30_000), internal.claim.watch, { turn });
  },
});

export async function close(ctx: MutationCtx, turn: Id<"turns">, why: string) {
  const t = (await ctx.db.get("turns", turn))!;
  if (t.state === "over") return;
  if (t.state !== "starting") await settle(ctx, t); // while it is starting, whoever starts it settles
  await ctx.db.patch("turns", turn, { state: "over", why, changedAt: Date.now() });
  await part(ctx, t);
  await stand(ctx, turn);
  await knock(ctx);
  await refresh(ctx);
}
/** Wipes this computer. The visitor is first in line for another, three times at most. */
async function again(ctx: MutationCtx, t: Doc<"turns">) {
  await settle(ctx, t);
  await ctx.db.patch("turns", t._id, { state: "line", changedAt: Date.now() });
  await stand(ctx, t._id);
  if (t.tries >= TRIES) await close(ctx, t._id, "tries"); else await knock(ctx);
}
/** Frees the place. */
async function stand(ctx: MutationCtx, turn: Id<"turns">) {
  const seat = await ctx.db.query("seats").withIndex("by_turn", (q) => q.eq("turn", turn)).unique();
  if (seat) await ctx.db.delete("seats", seat._id);
}
/** Wipes the computer and gives back the money it didn't use. */
async function settle(ctx: MutationCtx, t: Doc<"turns">) {
  const now = Date.now(), used = t.startedAt ? (Math.ceil((now - t.startedAt) / 1000) + 5) * RATE : 0;
  if (t.daytona) await ctx.scheduler.runAfter(0, internal.daytona.wipe, { id: t.daytona, tries: 0 });
  if (t.held > used) { await ctx.db.insert("refunds", { pot: t.pot!, amount: t.held - used, heldAt: t.heldAt ?? t.changedAt, unused: !t.readyAt }); await knock(ctx); }
  await ctx.db.patch("turns", t._id, { held: 0, daytona: undefined, address: undefined, readyAt: undefined, endsAt: undefined });
}
