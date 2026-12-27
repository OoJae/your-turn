// What everybody may see: how full the house is, and everyone's sea, which shows where people clicked and what that did to the photo.
import { defineBatchWorkerValidators, ping } from "@convex-dev/batch-worker";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, internalQuery, query, type MutationCtx } from "./_generated/server";
import { inside, line } from "./admission";
import { MOST, read, today } from "./budget";
import { close } from "./claim";
import { colour } from "./schema";

const COLOURS = ["pink", "white", "green", "other"] as const, NEWEST = 200;
const BUSY = 10_000, CALM = 20_000; // ms between two updates, while people wait in line and while nobody does
const LONGEST = 100; // whoever would stand behind a hundred others is told at once, and doesn't wait

type House = Pick<Doc<"house">, "inside" | "computers" | "left" | "line">;
const plain = ({ inside, computers, left, line }: House): House => ({ inside, computers, left, line });
const same = (a: House | null, b: House) => !!a && a.inside === b.inside && a.computers === b.computers && a.left.everyone === b.left.everyone && a.left.contest === b.left.contest && a.line.join() === b.line.join();

export const house = query({ args: {}, handler: async (ctx) => { const h = await ctx.db.query("house").first(); return h && plain(h); } });
export const sea = query({ args: {}, handler: async (ctx) => { const s = await ctx.db.query("sea").first(); return s && { dots: s.dots, boats: s.boats, totals: s.totals, counts: s.counts }; } });

/** Something changed that everybody sees. However much happens, a page gets one update in ten seconds. */
export const refresh = (ctx: MutationCtx): Promise<unknown> => ping(ctx, components.batchWorker, { name: "house", workQuery: internal.answers.news, workerMutation: internal.answers.hang, config: { debounceMs: 2000 } });
/** At midnight the day's turns start again without anybody doing anything. */
export const newDay = internalMutation({ args: {}, handler: async (ctx): Promise<void> => { await refresh(ctx); } });

const work = defineBatchWorkerValidators({ batch: {
  fresh: v.array(v.object({ x: v.number(), y: v.number(), colour })),
  inside: v.number(), computers: v.number(), left: v.object({ everyone: v.number(), contest: v.number() }),
  line: v.array(v.id("turns")), // the contest's visitors first, then whoever came first
} });
export const news = internalQuery({
  args: work.vQueryArgs, returns: work.vQueryReturns,
  handler: async (ctx, { cursor }) => {
    const now = Date.now(), everyone = (await read(ctx, "everyone", now)).pot, contest = (await read(ctx, "contest", now)).pot;
    const first = await line(ctx, true, 2 * LONGEST), then = await line(ctx, false, 2 * LONGEST - first.length);
    const is = { inside: (await inside(ctx)).length, computers: everyone.computers + contest.computers, line: [...first, ...then], left: { everyone: Math.floor(today(everyone, now) / MOST), contest: Math.floor(today(contest, now) / MOST) } };
    const clicks = await ctx.db.query("answers").withIndex("by_at", (q) => q.gt("at", cursor ?? 0n)).take(NEWEST);
    if (!clicks.length && same(await ctx.db.query("house").first(), is)) return { kind: "idle" as const, cooldownMs: 0 };
    return { kind: "work" as const, batch: { ...is, fresh: clicks.map(({ x, y, colour }) => ({ x, y, colour })) }, cursor: clicks.at(-1)?.at ?? cursor };
  },
});
export const hang = internalMutation({
  args: work.vMutationArgs,
  handler: async (ctx, { fresh, ...is }) => {
    for (const late of is.line.splice(LONGEST)) if ((await ctx.db.get("turns", late))?.state === "line") await close(ctx, late, "busy");
    const old = await ctx.db.query("house").first();
    if (!old) await ctx.db.insert("house", is); else if (!same(old, is)) await ctx.db.replace("house", old._id, is);
    if (fresh.length) {
      const s = await ctx.db.query("sea").first(), totals = { pink: 0, white: 0, green: 0, other: 0, photo: 0, together: 0, apart: 0, poster: 0, ...s?.totals }, counts: Record<string, number> = { ...s?.counts };
      for (const { colour: c } of fresh) if (c in totals) totals[c as keyof typeof totals]++; else counts[c] = (counts[c] ?? 0) + 1;
      const dots = [...(s?.dots ?? []), ...fresh.flatMap((a) => { const c = COLOURS.indexOf(a.colour as (typeof COLOURS)[number]); return c < 0 ? [] : a.x + 1280 * (a.y + 720 * c); })].slice(-NEWEST);
      const boats = [...(s?.boats ?? []), ...fresh.filter((a) => a.colour === "poster").map((a) => a.x + 1280 * a.y)].slice(-NEWEST); // one for each finished poster
      if (s) await ctx.db.replace("sea", s._id, { totals, dots, boats, counts }); else await ctx.db.insert("sea", { totals, dots, boats, counts });
    }
    return { debounceMs: is.line.length ? BUSY : CALM };
  },
});
