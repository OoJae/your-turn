/// <reference types="vite/client" />
// The manual's lines that Firecrawl looks up, and the reports that go to Sentry, against stand-ins for both.
import batchWorker from "@convex-dev/batch-worker/test";
import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { sentence } from "../convex/firecrawl";
import schema from "../convex/schema";
import { MANUAL as LIST } from "../lessons/guest-list";
import { MANUAL as PHOTO } from "../lessons/old-photo";
import { MANUAL as POSTER } from "../lessons/poster";
import { MANUALS } from "../lessons/shelf";

const modules = import.meta.glob("../convex/**/*.*s"), NOON = Date.UTC(2027, 0, 4, 12), DAY = 86_400_000, BROWSER = "a-browser-that-nobody-may-know";
let crawled: { url: string; formats: unknown[] }[], sent: { url: string; init: RequestInit }[], answer: (n: number) => Response, sentry: () => Response;
const page = "# 8.10. Levels\n\nThe Levels tool can make an image **lighter** or darker, and [change its contrast](x.html).\n\nAnother line that stands here as well.";
const found = (highlights: string | null, markdown = page) => Response.json({ success: true, data: { highlights, markdown } });

beforeEach(() => {
  vi.useFakeTimers({ now: NOON }); crawled = []; sent = []; answer = () => found("Another line that stands here as well."); sentry = () => Response.json({ id: "1" });
  vi.stubEnv("DAYTONA_API_KEY", "not-a-real-key"); vi.stubEnv("FIRECRAWL_API_KEY", "fc-not-a-real-key"); vi.stubEnv("SENTRY_DSN", "https://abc123@o1.ingest.us.sentry.io/42");
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url.startsWith("https://api.firecrawl.dev/")) { crawled.push(JSON.parse(init.body as string)); return answer(crawled.length); }
    if (url.includes("sentry.io")) { sent.push({ url, init }); return sentry(); }
    if (url.endsWith("/from-snapshot")) return Response.json({ id: "box-1", status: "running" });
    if (url.endsWith("/signed-preview-urls")) return Response.json({ url: "https://6080-box.example.com" });
    return Response.json({});
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

async function open() {
  const t = convexTest(schema, modules); rateLimiter.register(t); batchWorker.register(t);
  await t.mutation(internal.visits.publish, { slug: "old-photo-1798177267508", title: "Bring back an old photo", snapshot: "saved-1" });
  const pass = async (seconds: number) => { for (let ms = 0; ms < seconds * 1000; ms += 500) { vi.advanceTimersByTime(500); await t.finishInProgressScheduledFunctions(); } };
  const come = async (browser = BROWSER) => {
    const { turn } = await t.withRequestMetadata({ ip: "203.0.113.7" }).mutation(api.admission.ask, { browser, lesson: "old-photo-1798177267508", contest: false }) as { turn: Id<"turns"> }, me = { turn, browser };
    return { me, stuck: (step: "click" | "ok", phone = false) => t.mutation(api.sentry.stuck, { ...me, step, phone, recording: false }) };
  };
  /** Reads while the clock runs, because it waits before it asks again. */
  const read = async () => { let done = false; const it = t.action(internal.firecrawl.read, {}).finally(() => { done = true; }); while (!done) { await vi.advanceTimersByTimeAsync(500); } return it; };
  return { t, pass, come, read };
}
const MANUAL: Record<string, { url: string; find: string }> = { ...PHOTO, ...LIST, ...POSTER, ...MANUALS }, ALL = Object.keys(MANUAL).length;
/** What Sentry was told: the envelope's three lines. */
const told = (n = 0) => { const [head, item, event] = (sent[n].init.body as string).split("\n"); return { head: JSON.parse(head), item: JSON.parse(item), event: JSON.parse(event), size: new TextEncoder().encode(event).length }; };

test("a sentence counts only if it is whole, short, and really stands on the page", () => {
  expect(sentence("The Levels tool can make an image lighter or darker, and change its contrast.", page)).toBe("The Levels tool can make an image lighter or darker, and change its contrast.");
  expect(sentence("8.10. Levels\n\nThe Levels tool can make an image **lighter** or darker, and [change its contrast](x.html).", page)).toBe("The Levels tool can make an image lighter or darker, and change its contrast.");
  expect(sentence("The Levels tool brings back any photo by magic. Another line that stands here as well.", page)).toBe("Another line that stands here as well."); // the first one was made up
  expect(sentence("Drop them into the layout areas &quot;Filters&quot; and &quot;Row Fields&quot;.", "Drop them into the layout areas &quot;Filters&quot; and &quot;Row Fields&quot;.")).toBe('Drop them into the layout areas "Filters" and "Row Fields".');
  expect(sentence("To rotate, click the Straighten button after measuring the angle.", "To rotate, click\nthe\n_Straighten_ button after measuring the angle, or not. To rotate, click\nthe\n_Straighten_ button after measuring the angle.")).toBe("To rotate, click the Straighten button after measuring the angle."); // as Firecrawl really sends them
  expect(sentence("| Condition | Description |\n| --- | --- |\n| is duplicate | The cell and at least one other cell in the range have equal contents. |", "| is error | The cell shows an error. |\n| is duplicate | The cell and at least one other cell in the range have equal contents. |")).toBe("The cell and at least one other cell in the range have equal contents."); // out of a table
  expect(sentence("and change its contrast.", page)).toBeUndefined();
  expect(sentence("", page)).toBeUndefined();
  expect(sentence(`${"Long ".repeat(50)}sentence.`, `${"Long ".repeat(50)}sentence.`)).toBeUndefined();
});
test("reads the manual's page for every step, and not again before two weeks are over", async () => {
  const { t, read } = await open();
  expect(await t.query(api.firecrawl.manual, {})).toBeNull();
  await read();
  expect(crawled.map((c) => c.url)).toEqual(Object.values(MANUAL).map((m) => m.url)); expect(crawled[0].formats).toEqual(["markdown", { type: "highlights", query: MANUAL.hair.find, maxCharacters: 600 }]);
  const manual = (await t.query(api.firecrawl.manual, {}))!; expect(manual.lines.map((l) => l.step).sort()).toEqual(Object.keys(MANUAL).sort()); expect(manual.lines[0]).toEqual({ step: "hair", says: "Another line that stands here as well.", url: MANUAL.hair.url });
  await read(); expect(crawled.length).toBe(ALL);
  vi.setSystemTime(NOON + 14 * DAY); answer = (n) => (n === ALL + 1 ? found("The Levels tool can make an image lighter or darker, and change its contrast.") : found("Nothing of this is on the page at all.")); await read();
  const next = (await t.query(api.firecrawl.manual, {}))!; expect(next.lines.length).toBe(ALL); expect(next.lines.find((l) => l.step === "hair")!.says).toMatch(/^The Levels/); expect(next.lines.find((l) => l.step === "undo")!.says).toMatch(/^Another/); // what wasn't found again stays
});
test("asks Firecrawl again when it is busy, not when it refuses, and nothing that is there gets lost", async () => {
  const { t, read } = await open(); vi.spyOn(console, "warn").mockImplementation(() => {});
  answer = (n) => (n === 1 ? new Response("{}", { status: 429, headers: { "Retry-After": "2" } }) : found("Another line that stands here as well.")); await read(); expect(crawled.length).toBe(ALL + 1);
  vi.setSystemTime(NOON + 14 * DAY); crawled = []; answer = () => new Response("{}", { status: 402 }); await read(); expect(crawled.length).toBe(ALL);
  expect((await t.query(api.firecrawl.manual, {}))!.lines.length).toBe(ALL);
  vi.stubEnv("FIRECRAWL_API_KEY", ""); crawled = []; await read(); expect(crawled.length).toBe(0);
});
test("a new lesson's steps are looked up at once, and only these", async () => {
  const { t, read } = await open(); await t.mutation(internal.firecrawl.keep, { lines: Object.entries(PHOTO).map(([step, { url }]) => ({ step, says: "A line from yesterday, before there were other lessons.", url })) }); await read();
  expect(crawled.map((c) => c.url)).toEqual([...Object.values(LIST), ...Object.values(POSTER), ...Object.values(MANUALS)].map((m) => m.url)); const { lines } = (await t.query(api.firecrawl.manual, {}))!; expect(lines.length).toBe(ALL); expect(lines.filter((l) => l.says.includes("yesterday")).length).toBe(Object.keys(PHOTO).length);
});
test("whoever is stuck is counted once for each step, and Sentry hears where, but not who", async () => {
  const { pass, come } = await open(), one = await come(), two = await come("somebody-else-altogether");
  expect(await one.stuck("click", true)).toEqual({ before: 0, noted: true }); expect(await one.stuck("click", true)).toEqual({ before: 0, noted: false });
  expect(await two.stuck("click")).toEqual({ before: 1, noted: true }); expect(await two.stuck("ok")).toEqual({ before: 0, noted: true });
  await pass(1); expect(sent.length).toBe(3); expect(sent[0].url).toBe("https://o1.ingest.us.sentry.io/api/42/envelope/");
  expect(sent[0].init.headers).toMatchObject({ "X-Sentry-Auth": "Sentry sentry_version=7, sentry_client=your-turn/1, sentry_key=abc123" });
  const { head, item, event, size } = told(); expect(item).toEqual({ type: "event", length: size }); expect(event.event_id).toBe(head.event_id); expect(event.event_id).toMatch(/^[0-9a-f]{32}$/);
  expect(event).toMatchObject({ message: 'Stuck at "click" in old-photo', level: "info", fingerprint: ["stuck", "old-photo", "click"], tags: { step: "click", on: "phone", in: "real computer" }, sdk: { settings: { infer_ip: "never" } } });
  expect(told(1).event.fingerprint).toEqual(event.fingerprint); expect(told(2).event.fingerprint).not.toEqual(event.fingerprint);
  for (const s of sent) for (const secret of [BROWSER, "somebody-else-altogether", "203.0.113", one.me.turn, two.me.turn, "6080-box"]) expect(JSON.stringify(s)).not.toContain(secret);
});
test("nobody can report for somebody else, and nothing breaks without Sentry", async () => {
  const { t, pass, come } = await open(), one = await come();
  expect(await t.mutation(api.sentry.stuck, { turn: one.me.turn, browser: "a stranger", step: "click", phone: false, recording: false })).toBeNull();
  vi.stubEnv("SENTRY_DSN", ""); expect(await one.stuck("click")).toEqual({ before: 0, noted: false }); await pass(1); expect(sent.length).toBe(0);
});
test("a broken page is reported without addresses, and twenty times a day at most", async () => {
  const { t, pass } = await open(); vi.spyOn(console, "warn").mockImplementation(() => {});
  sentry = () => new Response("", { status: 429 });
  for (let i = 0; i < 45; i++) await t.mutation(api.sentry.broke, { what: `TypeError: no answer from wss://6080-secret.example.com/websockify?token=1 ${"x".repeat(400)}`, where: "/assets/index-abc.js:1:234 <b>" });
  await pass(1); expect(sent.length).toBe(20); const { event } = told(); expect(event.message.length).toBeLessThan(161); expect(event.message).toMatch(/^TypeError: no answer from … x/); expect(event.tags.where).toBe("/assets/index-abc.js:1:234b"); expect(event.level).toBe("error");
});
test("a computer that wouldn't come is reported as well", async () => {
  const { t, pass, come } = await open(), one = await come(); vi.spyOn(console, "error").mockImplementation(() => {}); vi.spyOn(console, "warn").mockImplementation(() => {});
  await pass(1); const plain = fetch; vi.stubGlobal("fetch", async (url: string, init: RequestInit) => (url.endsWith("/from-snapshot") ? new Response('{"code":"NO_ROOM"}', { status: 400 }) : plain(url, init)));
  await t.action(api.daytona.bring, one.me); await pass(1);
  expect(sent.length).toBe(1); expect(told().event).toMatchObject({ message: "Daytona gave no computer", level: "error", fingerprint: ["computer", "none"] });
});
