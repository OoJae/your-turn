// What we note about a visit is deleted after 30 days, as the about page promises. Only everyone's dots and the counts stay, and they say nothing about anybody.
import { components, internal } from "./_generated/api";
import type { TableNames } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";

const KEPT = 30 * 86_400_000, BATCH = 200; // ms, and rows of one table at a time

/** Deletes some old rows. True if there may be more of them. */
async function clear(ctx: MutationCtx, table: Extract<TableNames, "answers" | "pulses" | "turns">, before: number) {
  const old = await ctx.db.query(table).withIndex("by_creation_time", (q) => q.lt("_creationTime", before)).take(BATCH);
  for (const row of old) await ctx.db.delete(row._id);
  return old.length === BATCH;
}
export const old = internalMutation({ args: {}, handler: async (ctx) => {
  const before = Date.now() - KEPT, more = [await clear(ctx, "answers", before), await clear(ctx, "pulses", before), await clear(ctx, "turns", before)];
  if (more.includes(true)) await ctx.scheduler.runAfter(0, internal.forget.old, {});
  else await ctx.runMutation(components.rateLimiter.lib.clearAll, { before }); // who asked how often. It goes on by itself until it is done.
} });
