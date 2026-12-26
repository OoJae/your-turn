// Who gets in, and who waits. A crowd only joins the line. One doorkeeper lets people in, batch after batch,
// so forty arriving in the same second don't trip over each other.
import { defineBatchWorkerValidators, ping } from "@convex-dev/batch-worker";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import { internalMutation, internalQuery, mutation, type MutationCtx, type QueryCtx } from "./_generated/server";
import { refresh } from "./answers";
import { giveBack, given, hold, MOST, type PotName, read, today } from "./budget";
import { close } from "./claim";
import { refusal } from "./visits";
import { potName } from "./schema";

export const AT_ONCE = 40, KEPT = 5; // computers at once, and how many of those only the contest's visitors may use

export const ask = mutation({
  args: { browser: v.string(), lesson: v.string(), contest: v.boolean() },
  handler: async (ctx, { browser, lesson: slug, contest }) => {
    const now = Date.now();
    if (browser.length < 16 || browser.length > 64) return { now, why: "closed" };
    const lesson = await ctx.db.query("lessons").withIndex("by_slug", (q) => q.eq("slug", slug)).unique();
    if (!lesson) return { now, why: "closed" };
    const { left, why } = await refusal(ctx, { browser, contest });
    if (why) return { now, why };
    // One computer per browser. Asking again gives the old one back.
    const old = await ctx.db.query("turns").withIndex("by_browser", (q) => q.eq("browser", browser)).order("desc").first();
    if (old) await close(ctx, old._id, "again");
    const turn = await ctx.db.insert("turns", { browser, lesson: lesson._id, contest, state: "line", changedAt: now, tries: 0, held: 0 });
    await ctx.db.insert("pulses", { turn, at: now, step: "film", marks: 0 });
    await ctx.scheduler.runAfter(20_000, internal.claim.watch, { turn });
    await knock(ctx);
    await refresh(ctx); // every page can see who waits
    return { now, turn, left: left - 1 }; // `left`: turns after this one
  },
});

/** Wakes the doorkeeper: somebody joined the line, or a place or money came back. */
export const knock = (ctx: MutationCtx): Promise<unknown> => ping(ctx, components.batchWorker, { name: "door", workQuery: internal.admission.atTheDoor, workerMutation: internal.admission.letIn });

export const inside = (ctx: Pick<QueryCtx, "db">) => ctx.db.query("seats").take(AT_ONCE);
/** The first few who wait, longest wait first. */
export const line = async (ctx: Pick<QueryCtx, "db">, contest: boolean, few: number) =>
  (await ctx.db.query("turns").withIndex("by_state", (q) => q.eq("state", "line").eq("contest", contest)).take(Math.max(0, few))).map((t) => t._id);

const work = defineBatchWorkerValidators({ batch: {
  refunds: v.array(v.object({ id: v.id("refunds"), pot: potName, amount: v.number(), heldAt: v.number(), unused: v.boolean() })),
  next: v.array(v.id("turns")),
} });
/** The contest's visitors first, then whoever came first. */
export const atTheDoor = internalQuery({
  args: work.vQueryArgs, returns: work.vQueryReturns,
  handler: async (ctx) => {
    const taken = await inside(ctx), free = AT_ONCE - taken.length, others = AT_ONCE - KEPT - taken.filter((t) => !t.contest).length;
    const first = await line(ctx, true, free), then = await line(ctx, false, Math.min(free - first.length, others)), refunds = await ctx.db.query("refunds").take(100);
    if (!first.length && !then.length && !refunds.length) return { kind: "idle" as const, cooldownMs: 0 };
    return { kind: "work" as const, batch: { next: [...first, ...then], refunds: refunds.map(({ _id: id, pot, amount, heldAt, unused }) => ({ id, pot, amount, heldAt, unused })) } };
  },
});
export const letIn = internalMutation({
  args: work.vMutationArgs,
  handler: async (ctx, { refunds, next }) => {
    const now = Date.now();
    for (const { id, ...refund } of refunds) { await giveBack(ctx, refund, now); await ctx.db.delete("refunds", id); }
    for (const id of next) {
      const t = await ctx.db.get("turns", id);
      if (t?.state !== "line") continue; // left in the meantime
      const pots: PotName[] = t.contest ? ["contest", "everyone"] : ["everyone"], pot = await hold(ctx, pots, MOST, now, 1);
      if (!pot) {
        const all = await Promise.all(pots.map(async (p) => (await read(ctx, p, now)).pot)), enough = (f: (p: (typeof all)[0]) => number) => all.some((p) => f(p) >= MOST);
        await ctx.db.patch("turns", id, { state: "over", why: enough((p) => today(p, now)) ? "hour" : enough((p) => p.left) ? "spent" : "gone", changedAt: now }); continue;
      }
      const number = given((await read(ctx, "everyone", now)).pot) + given((await read(ctx, "contest", now)).pot);
      await ctx.db.patch("turns", id, { state: "asked", pot, held: MOST, heldAt: now, number, changedAt: now, startedAt: undefined });
      await ctx.db.insert("seats", { turn: id, contest: t.contest });
    }
    await refresh(ctx);
  },
});
