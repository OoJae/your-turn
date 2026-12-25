// Daytona runs the computers. Each visitor gets a copy of the lesson's saved one, with GIMP open and no internet.
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, env, internalAction } from "./_generated/server";

const SCREEN = 6080; // our own screen server's port. The visitor's address opens this one and nothing else.
const LABELS = { project: "your-turn", purpose: "visitor" };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class Refused extends Error { constructor(public status: number, text: string) { super(`Daytona said ${status} ${text}`); } }
async function ask(method: string, path: string, body?: object) {
  const headers = { Authorization: `Bearer ${env.DAYTONA_API_KEY}`, ...(body && { "Content-Type": "application/json" }) };
  const res = await fetch(`https://api.daytona.com${path}`, { method, headers, body: body && JSON.stringify(body) }), text = await res.text();
  if (!res.ok) throw new Refused(res.status, text.match(/"code"\s*:\s*"(\w+)"/)?.[1] ?? "");
  return text ? JSON.parse(text) : undefined;
}
const call = (...what: Parameters<typeof ask>) => Promise.race([ask(...what), sleep(15_000).then(() => { throw new Error("Daytona gave no answer"); })]);
/** Asks again while Daytona is busy or silent. Always with the same key, so a lost answer can't start a second computer. */
async function insist(method: string, path: string, body?: object) {
  for (let i = 0, until = Date.now() + 20_000; ; i++, await sleep(500)) try { return await call(method, path, body); } catch (e) {
    const busy = !(e instanceof Refused) || [429, 500, 502, 503, 504].includes(e.status) || /TRANSITION|NOT_READY|NOT_RUNNING/.test(e.message);
    if (!busy || Date.now() > until) throw e;
    if (!i) console.warn(`${(e as Error).message}, so we ask again`);
  }
}

/** Called by the page once it is let in. A crowd's calls run side by side. */
export const bring = action({
  args: { turn: v.id("turns"), browser: v.string() },
  handler: async (ctx, args): Promise<null> => {
    const job = await ctx.runMutation(internal.claim.start, args), { turn } = args;
    if (!job) return null;
    let id: string | undefined;
    try {
      let address = env.PRETEND_SCREEN;
      if (address) { await sleep(1500); id = `pretend-${job.key}`; } else {
        const { seconds, snapshot, key } = job;
        const made = await insist("POST", "/sandboxes/from-snapshot", { snapshot, region_id: "us", labels: LABELS, idempotency_key: key, wait_seconds: 3, lifecycle_policy: { timeout_seconds: seconds, on_timeout: "delete" } });
        id = made.id as string;
        for (let s = made.status, until = Date.now() + 45_000; s !== "running"; s = (await insist("GET", `/sandboxes/${id}?wait=running&timeout_ms=10000`)).status)
          if (/fail|error|lost|delet|stop|paus/.test(s) || Date.now() > until) throw new Error(`the computer is ${s}`);
        const { url } = await insist("POST", `/sandboxes/${id}/ports/${SCREEN}/signed-preview-urls`, { expires_in_seconds: 900 });
        address = `${url.replace(/^http/, "ws").replace(/\/$/, "")}/websockify`;
      }
      if (!(await ctx.runMutation(internal.claim.arrived, { turn, daytona: id, address: address! }))) await ctx.scheduler.runAfter(0, internal.daytona.wipe, { id, tries: 0 });
    } catch (e) {
      console.error((e as Error).message);
      const sure = id ? await wiped(id) : e instanceof Refused && e.status < 500;
      if (id && !sure) await ctx.scheduler.runAfter(2000, internal.daytona.wipe, { id, tries: 1 });
      await ctx.runMutation(internal.claim.refused, { turn, sure });
    }
    return null;
  },
});

async function wiped(id: string) {
  if (id.startsWith("pretend")) return true;
  return call("DELETE", `/sandboxes/${id}`).then(() => true, (e) => e instanceof Refused && e.status === 404);
}
export const wipe = internalAction({ args: { id: v.string(), tries: v.number() }, handler: async (ctx, { id, tries }) => {
  if (!(await wiped(id)) && tries < 4) await ctx.scheduler.runAfter(2000 * 2 ** tries, internal.daytona.wipe, { id, tries: tries + 1 });
} });
export const longer = internalAction({ args: { id: v.string(), seconds: v.number() }, handler: async (_, { id, seconds }) => {
  if (!id.startsWith("pretend")) await insist("PATCH", `/sandboxes/${id}/lifecycle-policy`, { timeout_seconds: seconds, on_timeout: "delete" });
} });

/** The last of three stops: finds what our clock and Daytona's own timer both missed. */
export const sweep = internalAction({ args: {}, handler: async () => {
  if (!env.DAYTONA_API_KEY) return;
  const { sandboxes } = await call("GET", `/sandboxes/search?limit=100&labels=${encodeURIComponent(JSON.stringify(LABELS))}`);
  const old = sandboxes.filter((s: { created_at: string; status: string }) => Date.now() - Date.parse(s.created_at) > 12 * 60_000 && !/delet/.test(s.status));
  for (const s of old) { console.error(`${s.id} was still ${s.status}`); await wiped(s.id); }
} });
