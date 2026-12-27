// Sentry gathers what goes wrong: the steps where people are stuck, computers that wouldn't come, and pages that broke. Never who it was: no name, no address, no picture.
import { v } from "convex/values";
import { STEPS } from "../lessons/shelf";
import { internal } from "./_generated/api";
import { env, internalAction, mutation, type MutationCtx } from "./_generated/server";
import { own } from "./inside";
import { mayReport } from "./visits";
import { whose } from "./schema";

type Kind = "stuck" | "computer" | "page";
/** Sends it a moment later, so that nobody waits. Reports with the `same` words become one issue with a count. False if it goes nowhere. */
export async function report(ctx: MutationCtx, kind: Kind, title: string, same: string[], tags: Record<string, string> = {}) {
  if (!env.SENTRY_DSN || !(await mayReport(ctx, kind))) return false;
  const { name } = await ctx.meta.getDeploymentMetadata();
  await ctx.scheduler.runAfter(0, internal.sentry.send, { kind, title, same, tags, copy: name });
  return true;
}
/** Sentry's envelope: https://develop.sentry.dev/sdk/foundations/envelopes/ */
export const send = internalAction({
  args: { kind: v.string(), title: v.string(), same: v.array(v.string()), tags: v.record(v.string(), v.string()), copy: v.string() },
  handler: async (_, { kind, title, same, tags, copy }) => {
    const { host, username, pathname } = new URL(env.SENTRY_DSN!), event_id = crypto.randomUUID().replaceAll("-", "");
    const event = JSON.stringify({
      event_id, timestamp: Date.now() / 1000, platform: "javascript", level: kind === "stuck" ? "info" : "error", environment: copy,
      message: title, fingerprint: [kind, ...same], tags: { kind, ...tags }, sdk: { name: "your-turn", version: "1", settings: { infer_ip: "never" } },
    });
    const body = [JSON.stringify({ event_id }), JSON.stringify({ type: "event", length: new TextEncoder().encode(event).length }), event, ""].join("\n");
    const res = await fetch(`https://${host}/api${pathname}/envelope/`, { method: "POST", body, headers: { "Content-Type": "application/x-sentry-envelope", "X-Sentry-Auth": `Sentry sentry_version=7, sentry_client=your-turn/1, sentry_key=${username}` } }).catch(() => undefined);
    if (!res?.ok) console.warn(`Sentry said ${res?.status ?? "nothing"}`); // not sent again: Sentry asks whoever is refused to be quiet
  },
});

/** The places where somebody can be stuck in the first three lessons. The others name theirs themselves (lessons/shelf.ts). */
const PLACES = new Set(["click", "drag", "ok", "undo", "own", "choose", "arrow", "letter", "sort", "lower", "pull", "raise", ...STEPS]);
/** Somebody pressed "I'm stuck". `before`: how many were stuck at this step before them. */
export const stuck = mutation({
  args: { ...whose, step: v.string(), phone: v.boolean(), recording: v.boolean() },
  handler: async (ctx, { step, phone, recording, ...who }) => {
    const t = PLACES.has(step) && (await own(ctx, who)); if (!t) return null;
    const count = await ctx.db.query("stuck").withIndex("by_step", (q) => q.eq("step", step)).unique(), again = t.stuck?.includes(step), people = count?.people ?? 0;
    if (again) return { before: people - 1, noted: false };
    await ctx.db.patch("turns", t._id, { stuck: [...(t.stuck ?? []), step] });
    if (count) await ctx.db.patch("stuck", count._id, { people: people + 1 }); else await ctx.db.insert("stuck", { step, people: 1 });
    const slug = (await ctx.db.get("lessons", t.lesson))!.slug.replace(/-\d+$/, ""); // without the number of its film
    return { before: people, noted: await report(ctx, "stuck", `Stuck at "${step}" in ${slug}`, [slug, step], { lesson: slug, step, on: phone ? "phone" : "computer", in: recording ? "recording" : "real computer" }) };
  },
});
/** The page itself broke (src/live/broke.ts). Anyone could write here, so it is short, without addresses, and there is little of it a day. */
export const broke = mutation({ args: { what: v.string(), where: v.string() }, handler: async (ctx, { what, where }) => {
  const short = what.replace(/\w+:\/\/\S+/g, "…").slice(0, 160), at = where.replace(/[^\w./:-]/g, "").slice(0, 80);
  await report(ctx, "page", short, [short], { where: at || "unknown" });
} });
