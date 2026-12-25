// The ledger. Free credit is all there is, so the most a computer could cost is set aside before it starts, and the unused part comes back.
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";

export const TURN = 180, LONGEST = 600, EXTRA = 60, MARGIN = 30; // seconds
export const RATE = 48; // micro-dollars a second: one core and 3 GiB, both fully used, in Daytona's region us, December 2026
export const MOST = (TURN + MARGIN) * RATE; // what one turn can cost
const DOLLAR = 1_000_000, HOUR = 3_600_000;

export type PotName = Doc<"pots">["name"];
type Pot = Omit<Doc<"pots">, "_id" | "_creationTime">;
const RULES: Record<PotName, { total: number; perDay: number; opens: number }> = {
  everyone: { total: 60 * DOLLAR, perDay: 2 * DOLLAR, opens: 0 },
  contest: { total: 40 * DOLLAR, perDay: 5 * DOLLAR, opens: Date.UTC(2027, 0, 15) },
};

/** The pot as it stands now: a new day or hour starts at nothing spent. */
export function current(pot: Pot, now: number): Pot {
  const hour = Math.floor(now / HOUR), day = Math.floor(hour / 24);
  return { ...pot, day, daySpent: pot.day === day ? pot.daySpent : 0, hour, hourSpent: pot.hour === hour ? pot.hourSpent : 0 };
}
export const given = (pot: Pot) => pot.given ?? pot.computers;
export const today = (pot: Pot, now: number) => (now < RULES[pot.name].opens ? 0 : Math.max(0, Math.min(pot.left, RULES[pot.name].perDay - pot.daySpent)));

/** What may still be spent this hour, so that no busy hour can empty a day. */
export function room(pot: Pot, now: number) {
  const atHourStart = RULES[pot.name].perDay - pot.daySpent + pot.hourSpent;
  const perHour = pot.name === "contest" ? atHourStart / 4 : DOLLAR;
  return Math.min(today(pot, now), perHour - pot.hourSpent);
}

export async function read(ctx: Pick<QueryCtx, "db">, name: PotName, now: number) {
  const doc = await ctx.db.query("pots").withIndex("by_name", (q) => q.eq("name", name)).unique();
  return { id: doc?._id, pot: current(doc ?? { name, computers: 0, left: RULES[name].total, day: 0, daySpent: 0, hour: 0, hourSpent: 0 }, now) };
}
async function write(ctx: MutationCtx, id: Doc<"pots">["_id"] | undefined, { name, computers, given, left, day, daySpent, hour, hourSpent }: Pot) {
  const pot = { name, computers, given, left, day, daySpent, hour, hourSpent };
  if (id) await ctx.db.replace("pots", id, pot); else await ctx.db.insert("pots", pot);
}

/** Sets aside the most this computer can cost. Says which pot it came from, or nothing when the money for now is gone. */
export async function hold(ctx: MutationCtx, names: PotName[], amount: number, now: number, computers = 0) {
  for (const name of names) {
    const { id, pot } = await read(ctx, name, now);
    if (room(pot, now) < amount) continue;
    await write(ctx, id, { ...pot, computers: pot.computers + computers, given: given(pot) + computers, left: pot.left - amount, daySpent: pot.daySpent + amount, hourSpent: pot.hourSpent + amount });
    return name;
  }
}
/** What wasn't used comes back into the day and hour that paid it. A computer that never came doesn't count as handed out. */
export async function giveBack(ctx: MutationCtx, { pot: name, amount, heldAt, unused }: Omit<Doc<"refunds">, "_id" | "_creationTime">, now: number) {
  const { id, pot } = await read(ctx, name, now), hour = Math.floor(heldAt / HOUR);
  await write(ctx, id, { ...pot, given: given(pot), computers: pot.computers - (unused ? 1 : 0), left: pot.left + amount,
    daySpent: pot.daySpent - (Math.floor(hour / 24) === pot.day ? Math.min(amount, pot.daySpent) : 0),
    hourSpent: pot.hourSpent - (hour === pot.hour ? Math.min(amount, pot.hourSpent) : 0) });
}
