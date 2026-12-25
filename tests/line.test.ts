import { afterEach, beforeEach, expect, test, vi } from "vitest";

/** A line that does only what the test says. */
class Fake extends EventTarget {
  static all: Fake[] = []; sent: string[] = []; closed = false;
  onopen: unknown = null; onerror: unknown = null; onclose: ((e: { code: number }) => void) | null = null;
  private listener: ((e: Event) => void) | null = null;
  constructor(readonly url: string) { super(); Fake.all.push(this); }
  get onmessage() { return this.listener; }
  set onmessage(f) { if (this.listener) this.removeEventListener("message", this.listener); if (f) this.addEventListener("message", f); this.listener = f; }
  send(words: string) { this.sent.push(words); }
  close() { this.closed = true; } // a dead line never says goodbye
  hear() { this.dispatchEvent(new Event("message")); }
}
class Closed { code: number; constructor(_: string, { code }: { code: number }) { this.code = code; } }
let line: typeof import("../src/live/line");
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }); vi.stubGlobal("window", globalThis); vi.stubGlobal("WebSocket", Fake); vi.stubGlobal("CloseEvent", Closed);
  Fake.all = []; vi.resetModules(); line = await import("../src/live/line"); // each visitor starts with the same patience
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
/** Opens a line the way Convex's client does, and notes when it was told that the line is gone. */
function open() {
  const ws = new (line.Line as unknown as new (url: string) => Fake)("wss://somewhere"), gone: number[] = [], from = performance.now();
  ws.onclose = () => gone.push(Math.round((performance.now() - from) / 1000));
  return { ws, gone };
}
const pass = (s: number) => vi.advanceTimersByTimeAsync(s * 1000);

test("a line that hangs at the start is left after 6 s, and the next one gets twice as long", async () => {
  const a = open(); await pass(5.9); expect(a.gone).toEqual([]); await pass(0.2); expect(a.gone).toEqual([6]); expect(a.ws.closed).toBe(true);
  const b = open(); await pass(11.9); expect(b.gone).toEqual([]); await pass(0.2); expect(b.gone).toEqual([12]);
  for (const s of [24, 40, 40]) { const c = open(); await pass(60); expect(c.gone).toEqual([s]); }
});

test("a healthy line is kept, however long nobody says anything on it", async () => {
  const { ws, gone } = open(); ws.send("hello"); await pass(0.3); ws.hear();
  for (let i = 0; i < 40; i++) { await pass(15); ws.hear(); } // ten minutes of Convex's signs of life
  expect(gone).toEqual([]); expect(ws.sent).toEqual(["hello"]);
});

test("without signs of life it is left before the next one but one", async () => {
  const { ws, gone } = open(); ws.send("hello"); await pass(0.3); ws.hear(); await pass(60);
  expect(gone).toEqual([21]);
});

test("a question without an answer ends it after 6 s, also when more questions follow", async () => {
  const { ws, gone } = open(); ws.send("hello"); await pass(0.3); ws.hear(); await pass(9.7);
  ws.send("a computer, please"); await pass(4); ws.send("still here"); await pass(4);
  expect(gone).toEqual([16]);
  await pass(120); ws.hear(); expect(gone).toEqual([16]); // told once, and never again
});

test("nothing reaches the client from a line that it was told is gone", async () => {
  const { ws, gone } = open(), heard = vi.fn(); ws.onmessage = heard; await pass(7); expect(gone).toEqual([6]);
  ws.hear(); expect(heard).not.toHaveBeenCalled();
});

test("a slow line gets more time, and a line that recovers gets less again", async () => {
  const slow = open(); slow.ws.send("hello"); await pass(4); slow.ws.hear(); // 4 s for an answer: now it may take 20
  slow.ws.send("a computer, please"); await pass(15); expect(slow.gone).toEqual([]); slow.ws.hear();
  slow.ws.send("still here"); await pass(0.2); slow.ws.hear(); slow.ws.send("still here"); await pass(7);
  expect(slow.gone).toEqual([25]); // 19.2 s, and 6 more
});

/** A host with one file of 100 bytes. Each answer: how many bytes come, and then "end", "break" or "hang". `parts`: it can send the rest of a file. */
function host(parts: boolean, ...answers: [bytes: number, then: "end" | "break" | "hang"][]) {
  const all = Uint8Array.from({ length: 100 }, (_, i) => i), asked: (string | null)[] = [];
  vi.stubGlobal("fetch", async (_: string, { headers, signal }: { headers: Record<string, string>; signal: AbortSignal }) => {
    const from = parts && headers.Range ? Number(headers.Range.slice(6, -1)) : 0, [bytes, then] = answers[asked.length] ?? [100, "end"], rest = all.slice(from, from + bytes); let i = 0;
    asked.push(headers.Range ?? null);
    if (from >= 100) return { ok: false, status: 416 };
    const read = async () => {
      if (i < rest.length) return { done: false, value: rest.slice(i, (i += 7)) };
      if (then === "end") return { done: true };
      if (then === "hang") await new Promise((r) => signal.addEventListener("abort", r));
      throw new TypeError("network error");
    };
    return { ok: true, status: from ? 206 : 200, body: { getReader: () => ({ read }) } };
  });
  return asked;
}
const right = Array.from({ length: 100 }, (_, i) => i);
async function get() { const got: number[] = [], done = line.download("film", (p) => got.push(...p)).then(() => "whole", (e: Error) => e.message); await pass(200); return { got, done: await Promise.race([done, "waiting"]) }; }

test("a download goes on where it broke", async () => {
  const asked = host(true, [30, "break"], [40, "hang"]);
  expect(await get()).toEqual({ got: right, done: "whole" }); expect(asked).toEqual([null, "bytes=30-", "bytes=70-"]);
});

test("a host that can only send whole files is no trouble", async () => {
  const asked = host(false, [30, "break"], [20, "break"], [64, "hang"]); // the second time it breaks before anything new came
  expect(await get()).toEqual({ got: right, done: "whole" }); expect(asked).toEqual([null, "bytes=30-", "bytes=30-", "bytes=64-"]);
});

test("a break after the very last byte is no trouble either", async () => {
  host(true, [100, "break"]); expect(await get()).toEqual({ got: right, done: "whole" });
});

test("a download gives up once six tries in a row brought nothing", async () => {
  const asked = host(true, ...Array.from({ length: 9 }, () => [0, "break"] as [number, "break"]));
  expect(await get()).toEqual({ got: [], done: "network error" }); expect(asked).toHaveLength(6);
});
