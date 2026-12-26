// Who may ask how often, how long we keep what we note about a visit, and which saved computer visitors get.
// Anyone can make up a browser name, so there is a limit for each network as well.
import { DAY, HOUR, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { TableNames } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";

const PER_DAY = { daily: 2, dailyContest: 4 };
const limits = new RateLimiter(components.rateLimiter, {
  // The day changes at midnight UTC, like the money's. A row keeps the day it began with, so if that ever changes, give these two new names.
  daily: { kind: "fixed window", rate: PER_DAY.daily, period: DAY, start: 0 },
  dailyContest: { kind: "fixed window", rate: PER_DAY.dailyContest, period: DAY, start: 0 },
  // A school class behind one address gets in. They are counted a moment later, so that they don't wait for each other.
  network: { kind: "token bucket", rate: 60, period: HOUR, applyUpdates: "asynchronously" },
  // Reports of each kind. Sentry's free plan takes 5,000 a month, and this is 1,860 at most.
  reports: { kind: "fixed window", rate: 20, period: DAY },
  // Friends that may be asked in. A moving hand calls Convex several times a second, so there is a stop for each hand too.
  invites: { kind: "fixed window", rate: 100, period: DAY },
  hand: { kind: "token bucket", rate: 200, period: MINUTE, capacity: 60 },
});
type Visitor = { browser: string; contest: boolean };

/** How many turns this visitor has left today, and why they may not ask now, if there is a reason. */
export async function refusal(ctx: MutationCtx, { browser, contest }: Visitor) {
  const kind = contest ? "dailyContest" : "daily";
  let left = PER_DAY[kind];
  while (left && !(await limits.check(ctx, kind, { key: browser, count: left })).ok) left--;
  if (!left) return { left, why: "used" };
  const { ip } = await ctx.meta.getRequestMetadata();
  return { left, why: ip && !(await limits.limit(ctx, "network", { key: rough(ip) })).ok ? "busy" : undefined };
}
/** One of today's turns is used, once the visitor is in their computer. Whoever never gets that far loses nothing. */
export const count = (ctx: MutationCtx, { browser, contest }: Visitor) => limits.limit(ctx, contest ? "dailyContest" : "daily", { key: browser });
export const mayReport = async (ctx: MutationCtx, kind: string) => (await limits.limit(ctx, "reports", { key: kind })).ok;
export const mayInvite = async (ctx: MutationCtx) => (await limits.limit(ctx, "invites")).ok;
export const mayPoint = async (ctx: MutationCtx, turn: string) => (await limits.limit(ctx, "hand", { key: turn })).ok;

/** A rough number for the visitor's network. Thousands of networks share each number, so it can't be turned back into an address. */
export function rough(ip: string) {
  let n = 0;
  for (const c of network(ip)) n = (n * 31 + c.charCodeAt(0)) % 1_000_003;
  return String(n);
}
/** One home has the whole second half of an IPv6 address to itself, so only the first half counts. */
export function network(ip: string) {
  if (!ip.includes(":") || ip.includes(".")) return ip.replace(/^.*:/, "");
  const [front, back] = ip.toLowerCase().split("::").map((half) => half.split(":").filter(Boolean));
  return [...front, ...Array(back ? 8 - front.length - back.length : 0).fill("0"), ...(back ?? [])].slice(0, 4).join(":");
}

const KEPT = 30 * DAY, BATCH = 200; // ms, and rows of one table at a time
/** Deletes some old rows. True if there may be more. */
async function clear(ctx: MutationCtx, table: Extract<TableNames, "answers" | "pulses" | "turns">, before: number) {
  const old = await ctx.db.query(table).withIndex("by_creation_time", (q) => q.lt("_creationTime", before)).take(BATCH);
  for (const row of old) await ctx.db.delete(row._id);
  return old.length === BATCH;
}
/** What we note about a visit is deleted after 30 days, as the about page promises. Only everyone's dots and the counts stay. */
export const forget = internalMutation({ args: {}, handler: async (ctx) => {
  const before = Date.now() - KEPT, more = [await clear(ctx, "answers", before), await clear(ctx, "pulses", before), await clear(ctx, "turns", before)];
  if (more.includes(true)) await ctx.scheduler.runAfter(0, internal.visits.forget, {});
  else await ctx.runMutation(components.rateLimiter.lib.clearAll, { before }); // who asked how often. It goes on by itself until it is done.
} });

/** A lesson was filmed: from now on visitors get a copy of this saved computer. */
export const publish = internalMutation({ args: { slug: v.string(), title: v.string(), snapshot: v.string() }, handler: async (ctx, lesson) => {
  const old = await ctx.db.query("lessons").withIndex("by_slug", (q) => q.eq("slug", lesson.slug)).unique();
  if (old) await ctx.db.replace("lessons", old._id, lesson); else await ctx.db.insert("lessons", lesson);
} });
