/// <reference types="vite/client" />
// The rules for handing out computers and money, played against a pretend Convex and a pretend Daytona.
import batchWorker from "@convex-dev/batch-worker/test";
import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { MOST, RATE, room } from "../convex/budget";
import { network, rough } from "../convex/visits";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.*s"), DAY = 86_400_000;
const NOON = Date.UTC(2027, 0, 4, 12), browser = (n: number) => `browser-number-${String(n).padStart(4, "0")}`;
let running: Map<string, { seconds: number }>, daytona: (path: string, method: string) => Response | undefined;

beforeEach(() => {
  vi.useFakeTimers({ now: NOON });
  vi.stubEnv("DAYTONA_API_KEY", "not-a-real-key");
  running = new Map(); daytona = () => undefined;
  let n = 0;
  vi.stubGlobal("fetch", async (url: string, init: { method: string; body?: string }) => {
    const path = url.replace("https://api.daytona.com", ""), odd = daytona(path, init.method), body = init.body && JSON.parse(init.body);
    if (odd) return odd;
    if (path === "/sandboxes/from-snapshot") { const id = `box-${++n}`; running.set(id, { seconds: body.lifecycle_policy.timeout_seconds }); return Response.json({ id, status: "running" }); }
    if (path.endsWith("/signed-preview-urls")) return Response.json({ url: "https://6080-box.example.com" });
    if (path.endsWith("/lifecycle-policy")) { running.get(path.split("/")[2])!.seconds = body.timeout_seconds; return Response.json({}); }
    if (init.method === "DELETE") { running.delete(path.split("/")[2]); return new Response(null, { status: 204 }); }
    throw new Error(`unexpected call ${init.method} ${path}`);
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

async function open() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t); batchWorker.register(t);
  await t.mutation(internal.visits.publish, { slug: "old-photo", title: "Bring back an old photo", snapshot: "saved-1" });
  /** Lets time pass in small steps, so everything that was planned happens in order. */
  const pass = async (seconds: number) => { for (let ms = 0; ms < seconds * 1000; ms += 500) { vi.advanceTimersByTime(500); await t.finishInProgressScheduledFunctions(); } };
  const ask = async (n: number, contest = false, ip?: string) => {
    const reply = await (ip ? t.withRequestMetadata({ ip }) : t).mutation(api.admission.ask, { browser: browser(n), lesson: "old-photo", contest }) as { turn?: Id<"turns">; why?: string };
    const me = { turn: reply.turn!, browser: browser(n) };
    return { ...reply, me, see: () => t.query(api.inside.mine, me), bring: () => t.action(api.daytona.bring, me),
      still: (active = false, marks: { x: number; y: number; colour: "white" | "green" | "poster" }[] = [], step = "click") => t.mutation(api.inside.still, { ...me, step, active, marks }) };
  };
  const pot = (name: "everyone" | "contest") => t.run((ctx) => ctx.db.query("pots").withIndex("by_name", (q) => q.eq("name", name)).unique());
  /** Where these visitors stand in line, as every page is told. 0: nowhere. */
  const stand = async (...who: { me: { turn: Id<"turns"> } }[]) => { const { line } = (await t.query(api.answers.house, {}))!; return who.map((v) => line.indexOf(v.me.turn) + 1); };
  return { t, pass, ask, pot, stand };
}

/** Daytona takes its time: the computer is being made until `done` is called. `begun` waits until it was really asked for. */
function slowStart(pass: (seconds: number) => Promise<void>) {
  let done = () => {}, asked = false; const held = new Promise<void>((r) => { done = r; }), plain = fetch;
  vi.stubGlobal("fetch", async (...a: Parameters<typeof fetch>) => { if (String(a[0]).endsWith("from-snapshot")) { asked = true; await held; } return plain(...a); });
  return { done, begun: async () => { for (let i = 0; i < 40 && !asked; i++) await pass(0.5); expect(asked).toBe(true); } };
}

test("a visitor gets a computer, leaves, and the unused money comes back", async () => {
  const { t, pass, ask, pot } = await open(), v = await ask(1);
  await pass(1);
  expect(await v.see()).toMatchObject({ state: "asked", number: 1 });
  expect((await pot("everyone"))!.daySpent).toBe(MOST);
  await v.bring();
  expect(await v.see()).toMatchObject({ state: "ready", address: "wss://6080-box.example.com/websockify", number: 1 });
  expect(Math.abs((await v.see())!.endsAt! - Date.now() - 180_000)).toBeLessThan(50);
  expect(running.get("box-1")).toEqual({ seconds: 210 });
  await pass(20);
  await t.mutation(api.inside.leave, v.me);
  await pass(2);
  expect(running.size).toBe(0);
  expect((await pot("everyone"))!.daySpent).toBe(25 * RATE);
  expect(await v.see()).toMatchObject({ state: "over", why: "left" });
});

test("nobody else can see, use or end a turn", async () => {
  const { t, pass, ask } = await open(), v = await ask(1), other = { ...v.me, browser: browser(2) };
  await pass(1); await v.bring();
  expect(await t.query(api.inside.mine, other)).toBeNull();
  await t.mutation(api.inside.leave, other); await t.mutation(api.claim.bad, other); await t.action(api.daytona.bring, other);
  expect(await v.see()).toMatchObject({ state: "ready" });
  expect(running.size).toBe(1);
});

test("asking twice for the same computer starts only one", async () => {
  const { pass, ask } = await open(), v = await ask(1);
  await pass(1);
  await Promise.all([v.bring(), v.bring(), v.bring()]);
  expect(running.size).toBe(1);
});

test("a closed tab gives the computer back within a minute and a half, an open one keeps it until the time is up", async () => {
  const { pass, ask } = await open(), closed = await ask(1), open_ = await ask(2);
  await pass(1); await closed.bring(); await open_.bring();
  for (let i = 0; i < 9; i++) { await pass(10); await open_.still(); }
  expect(await closed.see()).toMatchObject({ state: "over", why: "left" });
  expect(await open_.see()).toMatchObject({ state: "ready" });
  for (let i = 0; i < 10; i++) { await pass(10); await open_.still(); }
  expect(await open_.see()).toMatchObject({ state: "over", why: "time" });
  expect(running.size).toBe(0);
});

test("a busy visitor gets more time, ten minutes at most, but not while others wait", async () => {
  const { t, pass, ask } = await open(), v = await ask(1);
  await pass(1); await v.bring();
  let seconds = 0;
  while ((await v.see())!.state === "ready" && seconds < 900) { await pass(10); seconds += 10; await v.still(true); }
  expect(seconds).toBeGreaterThan(560); expect(seconds).toBeLessThan(640);
  expect(running.size).toBe(0);
  const w = await ask(2);
  await pass(1); await w.bring();
  await t.run(async (ctx) => { const lesson = (await ctx.db.query("lessons").first())!._id; const turn = await ctx.db.insert("turns", { browser: "x".repeat(16), lesson, contest: false, state: "line", changedAt: Date.now(), tries: 0, held: 0 }); await ctx.db.insert("pulses", { turn, at: Date.now() + DAY, step: "", marks: 0 }); });
  const before = (await w.see())!.endsAt;
  for (let i = 0; i < 17; i++) { await pass(10); await w.still(true); }
  expect((await w.see())!.endsAt).toBe(before);
});

test("40 at once: 35 for everyone, 5 kept for the contest, the rest wait and move up", async () => {
  const { t, pass, ask, stand } = await open(), all = [];
  await t.run((ctx) => ctx.db.insert("pots", { name: "everyone", computers: 0, left: 50e6, day: 0, daySpent: 0, hour: 0, hourSpent: 0 }));
  for (let i = 1; i <= 38; i++) all.push(await ask(i));
  const judge = await ask(100, true);
  await pass(4);
  const states = await Promise.all(all.map(async (v) => (await v.see())!));
  expect(states.filter((s) => s.state === "asked").length).toBe(35);
  expect(await stand(...all.slice(34))).toEqual([0, 1, 2, 3]);
  expect(await judge.see()).toMatchObject({ state: "asked" });
  expect(new Set(states.slice(0, 35).map((s) => s.number)).size).toBe(35);
  await t.mutation(api.inside.leave, judge.me); // that place stays kept for the contest
  await pass(12);
  expect(await all[35].see()).toMatchObject({ state: "line" });
  await t.mutation(api.inside.leave, all[4].me); await t.mutation(api.inside.leave, all[9].me);
  await pass(22);
  expect(await all[36].see()).toMatchObject({ state: "asked" });
  expect(await all[37].see()).toMatchObject({ state: "line" });
  expect(await stand(all[36], all[37])).toEqual([0, 1]);
}, 30_000);

test("a computer that never matches: three tries, then the recording", async () => {
  const { t, pass, ask } = await open(), v = await ask(1);
  for (let i = 1; i <= 3; i++) { await pass(1); expect(await v.see()).toMatchObject({ state: "asked", tries: i - 1 }); await v.bring(); await t.mutation(api.claim.bad, v.me); }
  await pass(2);
  expect(await v.see()).toMatchObject({ state: "over", why: "tries" });
  expect(running.size).toBe(0);
});

test("Daytona refuses: the money comes back. Daytona goes silent: it stays spent, because a computer may be running", async () => {
  const { pass, ask, pot } = await open();
  daytona = () => Response.json({ code: "LIMIT_EXCEEDED" }, { status: 403 });
  const v = await ask(1); await pass(1); await v.bring(); await pass(1);
  expect((await pot("everyone"))!.daySpent - MOST).toBeLessThanOrEqual(10 * RATE); // held again for the second try
  daytona = () => { throw new Error("socket closed"); };
  const w = await ask(2); await pass(1);
  const going = w.bring(); await pass(40); await going; await pass(1);
  expect((await pot("everyone"))!.daySpent).toBeGreaterThanOrEqual(2 * MOST);
});

test("a visitor who leaves while the computer is starting leaves nothing running", async () => {
  const { t, pass, ask, pot } = await open(), v = await ask(1), making = slowStart(pass);
  await pass(1);
  const going = v.bring(); await making.begun();
  expect(await v.see()).toMatchObject({ state: "starting" });
  await t.mutation(api.inside.leave, v.me); making.done(); await going; await pass(2);
  expect(running.size).toBe(0);
  expect(await v.see()).toMatchObject({ state: "over", why: "left" });
  expect((await pot("everyone"))!.daySpent).toBeLessThan(10 * RATE); // only the seconds it was starting
});

test("a visitor leaves while the computer is starting and Daytona won't delete it at first: we ask again", async () => {
  const { t, pass, ask } = await open(), v = await ask(1), making = slowStart(pass);
  await pass(1);
  let refusals = 2;
  daytona = (_, method) => (method === "DELETE" && refusals-- > 0 ? new Response("", { status: 503 }) : undefined);
  const going = v.bring(); await making.begun();
  await t.mutation(api.inside.leave, v.me); making.done(); await going;
  expect(running.size).toBe(1);
  await pass(12);
  expect(running.size).toBe(0);
});

test("a computer that Daytona lost is replaced, without asking about it over and over", async () => {
  const { pass, ask } = await open(), v = await ask(1);
  let looks = 0;
  daytona = (path, method) => {
    if (path === "/sandboxes/from-snapshot") return Response.json({ id: "box-lost", status: "pending" });
    if (method === "GET") { if (++looks > 30) throw new Error("this would never have ended"); return Response.json({ status: "lost" }); }
  };
  await pass(1);
  const going = v.bring(); await pass(20); await going;
  expect(looks).toBe(1);
  daytona = () => undefined;
  await pass(1); await v.bring();
  expect(await v.see()).toMatchObject({ state: "ready", tries: 2 });
});

test("Daytona doesn't answer at all: we ask again, and the same key can't start a second computer", async () => {
  const { pass, ask } = await open(), v = await ask(1), keys: string[] = [], plain = fetch;
  vi.stubGlobal("fetch", async (...a: Parameters<typeof fetch>) => {
    if (String(a[0]).endsWith("from-snapshot") && keys.push(JSON.parse(String(a[1]!.body)).idempotency_key) === 1) return new Promise<Response>(() => {});
    return plain(...a);
  });
  await pass(1);
  void v.bring();
  for (let i = 0; i < 60 && (await v.see())!.state !== "ready"; i++) await pass(0.5);
  expect(await v.see()).toMatchObject({ state: "ready", tries: 1 });
  expect(keys).toEqual([keys[0], keys[0]]);
});

test("when the money is gone no computer starts, for either pot", async () => {
  const { t, pass, ask } = await open();
  await t.run((ctx) => ctx.db.insert("pots", { name: "everyone", computers: 9, left: MOST - 1, day: 0, daySpent: 0, hour: 0, hourSpent: 0 }));
  const v = await ask(1), w = await ask(2, true);
  await pass(1); await v.bring(); await w.bring();
  expect(await v.see()).toMatchObject({ state: "over", why: "gone" }); // for good, so the page mustn't say "tomorrow"
  expect(await w.see()).toMatchObject({ state: "over", why: "spent" }); // the contest's own pot opens on 15 January
  expect(running.size).toBe(0);
});

test("no hour can empty a day", () => {
  const hour = Math.floor(NOON / 3_600_000), day = Math.floor(hour / 24), judging = Date.UTC(2027, 0, 16, 12), h = Math.floor(judging / 3_600_000);
  expect(room({ name: "everyone", computers: 0, left: 60e6, day, daySpent: 1.2e6, hour, hourSpent: 0.9e6 }, NOON)).toBeCloseTo(0.1e6);
  expect(room({ name: "contest", computers: 0, left: 40e6, day: Math.floor(h / 24), daySpent: 1e6, hour: h, hourSpent: 1e6 }, judging)).toBeCloseTo(0.25e6);
  expect(room({ name: "contest", computers: 0, left: 40e6, day, daySpent: 0, hour, hourSpent: 0 }, NOON)).toBeLessThanOrEqual(0);
});

test("one browser gets two turns a day, the contest's visitors four, and the page is told how many are left", async () => {
  const { t, pass, ask } = await open();
  for (const [who, contest, turns] of [[1, false, 2], [2, true, 4]] as const) {
    for (let left = turns - 1; left >= 0; left--) { const v = await ask(who, contest); expect(v).toMatchObject({ left }); await pass(1); await v.bring(); expect(await v.see()).toMatchObject({ state: "ready", took: expect.any(Number) }); await v.still(); await v.still(); await t.mutation(api.inside.leave, v.me); await pass(1); }
    expect(await ask(who, contest)).toMatchObject({ why: "used" });
  }
});
test("photos that people brought back are counted, and get no dot on the wall", async () => {
  const { t, pass, ask } = await open(), v = await ask(1);
  await pass(1); await v.bring();
  await t.mutation(api.inside.still, { ...v.me, step: "saved", active: true, marks: [{ x: 0, y: 0, colour: "photo" }] });
  await pass(25);
  expect(await t.query(api.answers.sea, {})).toEqual({ dots: [], totals: { pink: 0, white: 0, green: 0, other: 0, photo: 1, together: 0, apart: 0, poster: 0 }, boats: [], counts: {} });
});
test("a lesson of the shelf counts its first clicks and whoever finished it, and Convex takes no other word", async () => {
  const { t, pass, ask } = await open(), v = await ask(1);
  await pass(1); await v.bring();
  await t.mutation(api.inside.still, { ...v.me, step: "picture:flow", active: true, marks: ["picture:flow", "picture", "picture:nowhere", "something rude", "toString"].map((colour) => ({ x: 0, y: 0, colour })) });
  await pass(25);
  expect(await t.query(api.answers.sea, {})).toMatchObject({ dots: [], boats: [], counts: { picture: 1, "picture:flow": 1 } }); expect(Object.keys((await t.query(api.answers.sea, {}))!.counts!).length).toBe(2);
});
test("a second tab gets the computer, but not when no turn is left: then the first one keeps it", async () => {
  const { t, pass, ask } = await open(), first = await ask(1);
  await pass(1); await first.bring(); await first.still();
  const second = await ask(1); await pass(1); await second.bring(); await second.still();
  expect(await first.see()).toMatchObject({ state: "over", why: "again" }); expect(await second.see()).toMatchObject({ state: "ready" });
  expect(await t.mutation(api.admission.ask, { browser: browser(1), lesson: "old-photo", contest: false })).toMatchObject({ why: "used" });
  await pass(1);
  expect(await second.see()).toMatchObject({ state: "ready" }); expect(running.size).toBe(1);
});
test("a visitor whose line froze before a computer started has lost no turn", async () => {
  const { t, pass, ask } = await open();
  for (let i = 0; i < 3; i++) { const v = await ask(1); await pass(1); expect((await v.see())!.state).toBe("asked"); await t.mutation(api.inside.leave, v.me); await pass(1); }
  const v = await ask(1); await pass(1); await v.bring(); expect((await v.see())!.state).toBe("ready");
});
test("whoever never gets a computer loses no turn, however often it fails", async () => {
  const { pass, ask } = await open();
  daytona = () => Response.json({ code: "LIMIT_EXCEEDED" }, { status: 403 });
  for (let i = 0; i < 3; i++) {
    const v = await ask(1); expect(v).toMatchObject({ left: 1 });
    for (let tries = 0; tries < 3; tries++) { await pass(1); await v.bring(); }
    await pass(1); expect(await v.see()).toMatchObject({ state: "over", why: "tries" });
  }
});
test("a computer that comes costs no turn until its visitor is in it", async () => {
  const { pass, ask } = await open();
  for (const step of ["film", "waiting", "recording"]) { // the film was paused, or another tab was in front: nobody took the computer, and it went to somebody else
    const v = await ask(1); expect(v).toMatchObject({ left: 1 });
    await pass(1); await v.bring(); await v.still(false, [], step); await pass(90); expect(await v.see()).toMatchObject({ state: "over", why: "left" });
  }
});
test("a computer that comes too late for its visitor costs no turn", async () => {
  const { t, pass, ask } = await open(), v = await ask(1), making = slowStart(pass);
  await pass(1); const going = v.bring(); await making.begun();
  await t.mutation(api.inside.leave, v.me); making.done(); await going; await pass(2);
  expect(running.size).toBe(0); expect(await ask(1)).toMatchObject({ left: 1 });
});
test("the day changes at midnight UTC for everybody, whenever they came", async () => {
  const { t, pass, ask } = await open(), turn = async () => { const v = await ask(1); await pass(1); await v.bring(); await v.still(); await t.mutation(api.inside.leave, v.me); await pass(1); return v; };
  vi.setSystemTime(Date.UTC(2027, 0, 4, 22));
  expect(await turn()).toMatchObject({ left: 1 }); expect(await turn()).toMatchObject({ left: 0 }); expect(await ask(1)).toMatchObject({ why: "used" });
  vi.setSystemTime(Date.UTC(2027, 0, 4, 23, 59)); expect(await ask(1)).toMatchObject({ why: "used" });
  vi.setSystemTime(Date.UTC(2027, 0, 5, 0, 1)); expect(await turn()).toMatchObject({ left: 1 });
});
test("a second try for the same visitor doesn't cost a second turn", async () => {
  const { t, pass, ask } = await open(), v = await ask(1);
  await pass(1); await v.bring(); await v.still(); await t.mutation(api.claim.bad, v.me); await pass(1); await v.bring(); await v.still(); expect(await v.see()).toMatchObject({ state: "ready", tries: 2 });
  await t.mutation(api.inside.leave, v.me); await pass(1);
  expect(await ask(1)).not.toHaveProperty("why");
});

test("everyone's sea gathers the clicks, and the house shows who is inside", async () => {
  const { t, pass, ask } = await open(), v = await ask(1);
  await pass(1); await v.bring();
  await v.still(true, [{ x: 426, y: 433, colour: "green" }, { x: 299.4, y: 251, colour: "white" }, { x: 700.4, y: 500, colour: "poster" }]);
  await pass(25); const sea = await t.query(api.answers.sea, {});
  expect(sea!.totals).toEqual({ pink: 0, white: 1, green: 1, other: 0, photo: 0, together: 0, apart: 0, poster: 1 }); expect(sea!.boats).toEqual([700 + 1280 * 500]);
  expect(sea!.dots.map((d) => [d % 1280, Math.floor(d / 1280) % 720, Math.floor(d / 921_600)])).toEqual([[426, 433, 2], [299, 251, 1]]);
  expect(await t.query(api.answers.house, {})).toEqual({ computers: 1, inside: 1, left: { everyone: 197, contest: 0 }, line: [] });
  await t.mutation(api.inside.leave, v.me); await pass(25);
  expect(await t.query(api.answers.house, {})).toMatchObject({ inside: 0 });
  expect(await t.query(api.answers.sea, {})).toEqual(sea);
});

test("a closing page's beacon gives the computer back, and nonsense does nothing", async () => {
  const { t, pass, ask } = await open(), v = await ask(1);
  await pass(1); await v.bring();
  for (const body of ["nonsense", "null", "[]", "7"]) expect((await t.fetch("/leave", { method: "POST", body })).status).toBe(204);
  expect((await t.fetch("/leave", { method: "POST", body: JSON.stringify({ turn: "xx", browser: browser(1) }) })).status).toBe(204);
  expect(running.size).toBe(1);
  await t.fetch("/leave", { method: "POST", body: JSON.stringify(v.me) }); await pass(1);
  expect(running.size).toBe(0);
});

test("a long line: everyone can see their place, watching it costs nothing extra, and nobody waits behind a hundred", async () => {
  const { t, pass, ask, stand } = await open(), all: Awaited<ReturnType<typeof ask>>[] = [];
  await t.run((ctx) => ctx.db.insert("pots", { name: "everyone", computers: 0, left: 50e6, day: 0, daySpent: 0, hour: 0, hourSpent: 0 }));
  for (let i = 1; i <= 150; i++) all.push(await ask(i));
  const judges = [await ask(201, true), await ask(202, true), await ask(203, true), await ask(204, true), await ask(205, true), await ask(206, true)];
  await pass(5);
  expect(await stand(judges[4], judges[5], all[34], all[35], all[133], all[134])).toEqual([0, 0, 1, 2, 100, 0]); // 6 judges and 34 others are in
  expect(await all[133].see()).toMatchObject({ state: "line" });
  expect(await all[134].see()).toMatchObject({ state: "over", why: "busy" });
  expect(await all[149].see()).toMatchObject({ state: "over", why: "busy" });
  const read = await t.run(async (ctx) => { await ctx.runQuery(api.inside.mine, all[100].me); return (await ctx.meta.getTransactionMetrics()).documentsRead.used; });
  expect(read).toBe(1);
}, 40_000);

test("one network can't take every place, a school class can, and no address is kept", async () => {
  const { t, pass, ask } = await open(), crowd = async (from: number) => { for (let i = 0; i < 40; i++) expect(await ask(from + i, false, "203.0.113.7")).toHaveProperty("turn"); await pass(3); };
  await crowd(100); await crowd(200); // each time all in the same second: that is faster than the counting, so they all get in
  expect(await ask(1, false, "203.0.113.7")).toMatchObject({ why: "busy" }); // 80 of 60 are used
  expect(await ask(1, false, "203.0.113.8")).toHaveProperty("turn");
  vi.advanceTimersByTime(15 * 60_000); expect(await ask(2, false, "203.0.113.7")).toMatchObject({ why: "busy" }); // whoever took too much waits longer
  vi.advanceTimersByTime(10 * 60_000); expect(await ask(2, false, "203.0.113.7")).toHaveProperty("turn");
  expect(JSON.stringify(await t.run((ctx) => ctx.db.query("turns").collect()))).not.toContain("203.0.113");
  expect(network("2001:db8:1:2:aaaa::1")).toBe(network("2001:DB8:1:2:bbbb:cccc:dddd:eeee"));
  expect(network("2001:db8::1")).toBe("2001:db8:0:0"); expect(network("::ffff:203.0.113.7")).toBe("203.0.113.7");
  const numbers = new Set<string>(); for (let a = 0; a < 200; a++) for (let b = 0; b < 200; b++) numbers.add(rough(`10.${a}.${b}.1`));
  expect(rough("203.0.113.7")).toMatch(/^\d{1,7}$/); expect(numbers.size).toBeGreaterThan(30_000); expect(Math.max(...[...numbers].map(Number))).toBeLessThan(1_000_003);
}, 40_000);

test("money that comes back after midnight belongs to the day before", async () => {
  const { t, pass, ask, pot } = await open();
  vi.setSystemTime(Date.UTC(2027, 0, 4, 23, 59, 50));
  const v = await ask(1); await pass(1); await pass(12); // let in on Monday, the computer starts on Tuesday
  await t.run(async (ctx) => { const { _id, ...p } = (await ctx.db.query("pots").first())!; await ctx.db.patch("pots", _id, { day: p.day + 1, daySpent: 500_000, hour: p.hour + 1, hourSpent: 500_000 }); });
  await v.bring(); await t.mutation(api.inside.leave, v.me); await pass(2);
  expect(await pot("everyone")).toMatchObject({ daySpent: 500_000, hourSpent: 500_000 });
  expect((await pot("everyone"))!.left).toBeGreaterThan(60e6 - 10 * RATE);
});

test("only computers that really came count as handed out", async () => {
  const { t, pass, ask, pot } = await open(), never = await ask(1);
  await pass(1); await t.mutation(api.inside.leave, never.me); await pass(1);
  expect((await pot("everyone"))!.computers).toBe(0);
  daytona = () => Response.json({ code: "LIMIT_EXCEEDED" }, { status: 403 });
  const failed = await ask(2); for (let i = 0; i < 3; i++) { await pass(1); await failed.bring(); }
  await pass(1); expect(await failed.see()).toMatchObject({ state: "over", why: "tries" });
  daytona = () => undefined;
  const v = await ask(3); await pass(1); await v.bring(); await t.mutation(api.inside.leave, v.me); await pass(1);
  expect((await pot("everyone"))!.computers).toBe(1);
  expect(await v.see()).toMatchObject({ number: 5 }); // the four that never came leave a gap
});
test("two visitors never have the same number, even if somebody left before their computer came", async () => {
  const { t, pass, ask } = await open(), a = await ask(1), b = await ask(2);
  await pass(1); await b.bring(); await t.mutation(api.inside.leave, a.me); await pass(1);
  const c = await ask(3); await pass(1); await c.bring();
  expect([await b.see(), await c.see()]).toMatchObject([{ state: "ready", number: 2 }, { state: "ready", number: 3 }]);
});

test("this hour's money is gone, or today's: the page can tell which", async () => {
  const { t, pass, ask } = await open(), hour = Math.floor(NOON / 3_600_000), day = Math.floor(hour / 24), all = { name: "everyone" as const, computers: 9, left: 50e6, day, hour };
  const id = await t.run((ctx) => ctx.db.insert("pots", { ...all, daySpent: 995_000, hourSpent: 995_000 }));
  const v = await ask(1); await pass(1); expect(await v.see()).toMatchObject({ state: "over", why: "hour" });
  await t.run((ctx) => ctx.db.patch("pots", id, { daySpent: 1_995_000, hourSpent: 0 }));
  const w = await ask(2); await pass(1); expect(await w.see()).toMatchObject({ state: "over", why: "spent" });
});

test("odd clicks do no harm to everyone's sea", async () => {
  const { t, pass, ask } = await open(), v = await ask(1);
  await pass(1); await v.bring();
  await v.still(true, [{ x: NaN, y: Infinity, colour: "white" }, { x: -5, y: 1e9, colour: "white" }]);
  await pass(25);
  expect((await t.query(api.answers.sea, {}))!.dots).toEqual(Array(2).fill(1280 * (719 + 720)));
});

test("what we noted about a visit is gone after 30 days, however much it is. The dots and the counts stay", async () => {
  const { t, pass, ask, pot } = await open(), v = await ask(1);
  await pass(1); await v.bring(); await v.still(true, [{ x: 299, y: 251, colour: "white" }]); await pass(25);
  await t.run(async (ctx) => { for (let i = 0; i < 450; i++) await ctx.db.insert("answers", { turn: v.me.turn, x: i, y: 1, colour: "white", at: ctx.db.vars.commitTs }); });
  await t.mutation(api.inside.leave, v.me); await pass(25);
  const sea = await t.query(api.answers.sea, {}), rows = () => t.run(async (ctx) => [(await ctx.db.query("turns").collect()).length, (await ctx.db.query("pulses").collect()).length, (await ctx.db.query("answers").collect()).length]);
  vi.setSystemTime(Date.now() + 29 * DAY); await t.mutation(internal.visits.forget, {}); await pass(5);
  expect(await rows()).toEqual([1, 1, 451]);
  const young = await ask(2); await pass(1); await young.bring();
  vi.setSystemTime(Date.now() + 1.1 * DAY); await t.mutation(internal.visits.forget, {}); await pass(5);
  expect(await rows()).toEqual([1, 1, 0]); // only the second visitor's
  expect(await t.query(api.answers.sea, {})).toEqual(sea); expect((await pot("everyone"))!.computers).toBe(2);
});
