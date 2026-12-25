// Who may ask how often. Anyone can make up a browser name, so there is a limit for each network as well.
import { DAY, HOUR, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";

const PER_DAY = { daily: 2, dailyContest: 4 };
const limits = new RateLimiter(components.rateLimiter, {
  // The day changes at midnight UTC, like the money's. Without a start, each browser would get a day of its own, and "come back tomorrow" would often be wrong.
  // A row keeps the day that it began with. So if that ever changes, give these two new names.
  daily: { kind: "fixed window", rate: PER_DAY.daily, period: DAY, start: 0 },
  dailyContest: { kind: "fixed window", rate: PER_DAY.dailyContest, period: DAY, start: 0 },
  // A school class behind one address gets in, all at once. They are counted a moment later, so that they don't wait for each other. A network that took too much waits longer.
  network: { kind: "token bucket", rate: 60, period: HOUR, applyUpdates: "asynchronously" },
  // Reports of each kind. Sentry's free plan takes 5,000 a month, and this is 1,860 at most.
  reports: { kind: "fixed window", rate: 20, period: DAY },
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
