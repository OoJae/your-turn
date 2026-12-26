// A visitor can let a friend into their computer. The friend sees the same live screen and points with a hand of their own (hand.ts). If the visitor lets them, that hand clicks as well.
// Whoever has the link may come in while that computer runs. A friend needs no turn and no computer, so helping is free.
import { Presence } from "@convex-dev/presence";
import { v } from "convex/values";
import { components } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { own } from "./inside";
import { whose } from "./schema";
import { mayInvite, mayPoint } from "./visits";

const BEAT = 10_000; // ms between a friend's signs of life. They count as gone 25 s after the last one
const room = new Presence(components.presence);
const guest = { code: v.string(), me: v.string() }; // what a friend's page says: the secret from the link, and a random name for itself
type Words = { name: string; says: string; at: number };

/** The turn behind a link. None once its computer is wiped. */
export const behind = (ctx: Pick<QueryCtx, "db">, code: string) => ctx.db.query("turns").withIndex("by_code", (q) => q.eq("code", code)).unique();

/** The visitor's page makes up a secret and puts it into a link. This opens the door for it, or hands back the one that is open already. */
export const invite = mutation({ args: { ...whose, code: v.string() }, handler: async (ctx, { code, ...who }) => {
  const t = await own(ctx, who); if (t?.state !== "ready") return null;
  if (t.code) return t.code;
  if (code.length !== 36 || (await behind(ctx, code)) || !(await mayInvite(ctx))) return null;
  await ctx.db.patch("turns", t._id, { code });
  return code;
} });
/** A friend comes in, and says every ten seconds that they are still there. One at a time: two hands would only confuse. */
export const come = mutation({ args: guest, handler: async (ctx, { code, me }) => {
  const t = await behind(ctx, code); if (t?.state !== "ready" || me.length !== 36) return null;
  if ((await room.listRoom(ctx, code, true)).some((p) => p.userId !== me)) return { taken: true, now: Date.now() };
  const { roomToken, sessionToken } = await room.heartbeat(ctx, code, me, me, BEAT);
  if (t.friend?.me !== me) await ctx.db.patch("turns", t._id, { friend: { me, room: roomToken }, lent: undefined }); // a new friend starts without the mouse
  return { taken: false, bye: sessionToken, now: Date.now() };
} });
/** The friend's page is closing (http.ts). */
export const gone = internalMutation({ args: { bye: v.string() }, handler: (ctx, { bye }) => room.disconnect(ctx, bye) });

/** What the friend's page needs. Only the friend who is in gets the computer's address. */
export const look = query({ args: guest, handler: async (ctx, { code, me }) => {
  const t = await behind(ctx, code); if (!t) return null;
  if (t.friend?.me !== me) return { inside: false as const };
  const pulse = await ctx.db.query("pulses").withIndex("by_turn", (q) => q.eq("turn", t._id)).unique();
  return { inside: true as const, address: t.address, endsAt: t.endsAt, number: t.number, step: pulse?.step ?? "", lent: !!t.lent, pretend: !!t.daytona?.startsWith("pretend") };
} });
/** What the visitor's page shows of their friend. */
export const friend = query({ args: whose, handler: async (ctx, who) => {
  const t = await own(ctx, who); if (!t?.friend) return null;
  const { me, room: token } = t.friend, there = (await room.list(ctx, token)).find((p) => p.userId === me);
  return there?.online ? { me, lent: !!t.lent, ...((there.data ?? { name: "", says: "", at: 0 }) as Words) } : null;
} });

/** The friend's name, and a few words. Only the visitor sees them, and they are deleted together with the computer. */
export const say = mutation({ args: { ...guest, name: v.string(), says: v.string() }, handler: async (ctx, { code, me, name, says }) => {
  const t = await behind(ctx, code); if (t?.friend?.me !== me || !(await mayPoint(ctx, t._id))) return;
  await room.updateRoomUser(ctx, code, me, { name: name.trim().slice(0, 16), says: says.trim().slice(0, 80), at: Date.now() } satisfies Words);
} });
/** The visitor lets the friend click, or takes the mouse back. The clicks go through the visitor's page, so it can stop them at once. */
export const lend = mutation({ args: { ...whose, on: v.boolean() }, handler: async (ctx, { on, ...who }) => { const t = await own(ctx, who); if (t?.friend) await ctx.db.patch("turns", t._id, { lent: on }); } });

/** The computer is wiped: the link is dead, and what the friend said is gone. */
export async function part(ctx: MutationCtx, t: Doc<"turns">) {
  if (!t.code) return;
  await room.removeRoom(ctx, t.code);
  await ctx.db.patch("turns", t._id, { code: undefined, friend: undefined, lent: undefined });
}
