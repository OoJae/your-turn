/// <reference types="vite/client" />
// The rules for a friend who comes through a link: who gets in, what they may see, and what is left of them afterwards.
import batchWorker from "@convex-dev/batch-worker/test";
import batchedReplay from "@convex-dev/batched-replay/test";
import presence from "@convex-dev/presence/test";
import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import schema from "../convex/schema";
import { encode } from "uqr";

const modules = import.meta.glob("../convex/**/*.*s"), NOON = Date.UTC(2027, 0, 4, 12), BROWSER = "a-browser-that-nobody-may-know";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`, CODE = id(1), ADE = id(2), BEE = id(3), at = (x: number, k = 0) => ({ t: x, v: { x, y: 100, k } });

beforeEach(() => {
  vi.useFakeTimers({ now: NOON }); vi.stubEnv("DAYTONA_API_KEY", "not-a-real-key"); let n = 0;
  vi.stubGlobal("fetch", async (url: string) => (url.endsWith("/from-snapshot") ? Response.json({ id: `box-${++n}`, status: "running" }) : url.endsWith("/signed-preview-urls") ? Response.json({ url: `https://6080-box-${n}.example.com` }) : Response.json({})));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

async function open(ready = true) {
  const t = convexTest(schema, modules); rateLimiter.register(t); batchWorker.register(t); presence.register(t); batchedReplay.register(t);
  const pass = async (seconds: number) => { for (let ms = 0; ms < seconds * 1000; ms += 500) { vi.advanceTimersByTime(500); await t.finishInProgressScheduledFunctions(); } };
  await t.mutation(internal.visits.publish, { slug: "old-photo", title: "Bring back an old photo", snapshot: "saved-1" });
  const { turn } = await t.mutation(api.admission.ask, { browser: BROWSER, lesson: "old-photo", contest: false }), me = { turn: turn as Id<"turns">, browser: BROWSER };
  await pass(1); if (ready) await t.action(api.daytona.bring, me);
  const still = (step: string) => t.mutation(api.inside.still, { ...me, step, active: false, marks: [] });
  const friend = (who: string, code = CODE) => ({
    come: () => t.mutation(api.friends.come, { code, me: who }), look: () => t.query(api.friends.look, { code, me: who }), say: (name: string, says = "") => t.mutation(api.friends.say, { code, me: who, name, says }),
    move: (...samples: ReturnType<typeof at>[]) => t.mutation(api.hand.append, { room: code, stream: who, samples, duration: 300 }),
  });
  return { t, me, pass, still, friend, invite: (code = CODE) => t.mutation(api.friends.invite, { ...me, code }), sees: () => t.query(api.friends.friend, me) };
}

test("a friend comes through the link, sees the computer, says their name and points", async () => {
  const { t, me, still, friend, invite, sees } = await open(), ade = friend(ADE);
  expect(await ade.come()).toBeNull(); expect(await ade.look()).toBeNull(); // nobody has asked for a friend yet
  expect(await invite()).toBe(CODE); expect(await invite(id(9))).toBe(CODE); // the first link stays good
  expect(await sees()).toBeNull(); expect(await ade.look()).toEqual({ inside: false }); // no address before they are in
  expect(await ade.come()).toMatchObject({ taken: false }); await still("click");
  expect(await ade.look()).toMatchObject({ inside: true, address: "wss://6080-box-1.example.com/websockify", step: "click", number: 1, lent: false, pretend: false });
  expect(await sees()).toEqual({ me: ADE, name: "", says: "", at: 0, lent: false });
  await ade.say("  Ade  ", "x".repeat(200)); expect(await sees()).toMatchObject({ name: "Ade", says: "x".repeat(80) });
  await ade.move(at(10), at(200, 1), at(210, 2));
  expect((await t.query(api.hand.latest, { room: CODE, stream: ADE })).flatMap((b) => b.samples.map((s) => s.v))).toEqual([at(10).v, at(200, 1).v, at(210, 2).v]);
  await t.mutation(api.friends.lend, { ...me, on: true }); expect(await ade.look()).toMatchObject({ lent: true }); expect(await sees()).toMatchObject({ lent: true });
});

test("one friend at a time, and the next one starts without the mouse", async () => {
  const { t, me, pass, friend, invite, sees } = await open(), ade = friend(ADE), bee = friend(BEE); await invite();
  const { bye } = (await ade.come())!; await t.mutation(api.friends.lend, { ...me, on: true });
  expect(await bee.come()).toMatchObject({ taken: true }); expect(await bee.look()).toEqual({ inside: false }); await expect(bee.move(at(5))).rejects.toThrow("gone"); await bee.say("Bee"); expect(await sees()).toMatchObject({ me: ADE, name: "" });
  await t.mutation(internal.friends.gone, { bye: bye! }); expect(await sees()).toBeNull();
  expect(await bee.come()).toMatchObject({ taken: false }); expect(await sees()).toMatchObject({ me: BEE, lent: false }); expect(await ade.look()).toEqual({ inside: false }); await expect(ade.move(at(5))).rejects.toThrow("gone");
  for (let i = 0; i < 3; i++) { await pass(10); await bee.come(); } expect(await sees()).toMatchObject({ me: BEE });
  await pass(30); expect(await sees()).toBeNull(); // no word for 25 s: they are gone
});

test("nothing of a friend is left once the computer is wiped", async () => {
  const { t, me, pass, friend, invite, sees } = await open(), ade = friend(ADE); await invite(); await ade.come(); await ade.say("Ade", "Here"); await ade.move(at(10));
  await t.mutation(api.inside.leave, me); await pass(2);
  expect(await sees()).toBeNull(); expect(await ade.look()).toBeNull(); expect(await ade.come()).toBeNull(); await expect(ade.move(at(20))).rejects.toThrow("gone"); await expect(t.query(api.hand.latest, { room: CODE, stream: ADE })).rejects.toThrow("gone");
  const row = await t.run((ctx) => ctx.db.get("turns", me.turn)); expect(row).not.toHaveProperty("code"); expect(row).not.toHaveProperty("friend"); expect(JSON.stringify(row)).not.toContain(ADE);
});

test("only the visitor in the computer can ask a friend in, and nobody can take over a link", async () => {
  const early = await open(false); expect(await early.invite()).toBeNull(); // no computer yet
  const { t, me, invite } = await open(); expect(await t.mutation(api.friends.invite, { ...me, browser: "somebody-else-entirely", code: CODE })).toBeNull(); expect(await invite("short")).toBeNull();
  await invite();
  const other = { browser: "another-browser-of-somebody", lesson: "old-photo", contest: false }, turn = (await t.mutation(api.admission.ask, other)).turn as Id<"turns">; vi.advanceTimersByTime(1000); await t.finishInProgressScheduledFunctions(); await t.action(api.daytona.bring, { turn, browser: other.browser });
  expect(await t.mutation(api.friends.invite, { turn, browser: other.browser, code: CODE })).toBeNull(); // a code that is in use
  expect(await t.mutation(api.friends.lend, { ...me, on: true })).toBeNull(); expect(await t.query(api.friends.friend, me)).toBeNull(); // nobody there to lend it to
});

test("a hand that moves without end is stopped", async () => {
  const { friend, invite } = await open(), ade = friend(ADE); await invite(); await ade.come();
  let went = 0; await (async () => { for (; went < 200; went++) await ade.move(at(went)); })().catch((e) => expect(String(e)).toContain("too much")); expect(went).toBe(60);
});

test("the link's code holds as much as a phone needs", () => { const { size } = encode(`https://its-your-turn.pages.dev/#with=${CODE}`, { ecc: "M" }); expect(size).toBeLessThan(45); });
