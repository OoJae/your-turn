// The teacher's voice: every sentence that the teacher may say has a recording, and nothing is left over.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, test, vi } from "vitest";
import { assembly, lines, trimmed } from "../dev/voice";
import { SAY, UNDONE } from "../lessons/old-photo";
import { DONE, opening } from "../src/photo/coach";
import type { Teacher } from "../src/voice/voice";

const path = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url)), book = path("src/voice/teacher.json");
describe("the teacher's voice", () => {
  const all = lines();
  test("knows what the teacher may say, on a computer and on a phone", () => {
    for (const s of [...Object.values(SAY), ...UNDONE, opening(false), opening(true), DONE, "You picked something red, so the photo went green. Try the big sail.", "The yellow is gone. Save it, or try another spot.", "Kept. Now save your photo."]) expect(all).toContain(s);
    for (const s of ["And now “Sort”. But look, it’s asking me something.", "Only the names moved. Now the nut allergy is yours, and Zoe gets the walnut cake.", "There you are, right at the top, before Ada.", "Quick, undo it. Tap the curved arrow in the ring.", "Everything is back, and the names are still blue. So tap Sort again."]) expect(all).toContain(s);
    for (const s of all) expect(s).toMatch(/^[A-Z“][^{}<>]*[.?…”]$/);
    expect(all.filter((s) => /undefined|NaN|  /.test(s))).toEqual([]);
  });
  // The events as AssemblyAI's documentation shows them.
  const event = (data: { type: string }) => `event: ${data.type}\ndata: ${JSON.stringify(data)}\n\n`, words = [{ word: "Hello", start: 265, end: 530 }, { word: "there,", start: 546, end: 712 }, { word: "friend.", start: 845, end: 1126 }];
  const answer = (...pcm: string[]) => [{ type: "Begin", configuration: { sample_rate: 24000 } }, ...pcm.map((audio) => ({ type: "Audio", audio, flush_id: 0 })), { type: "FlushDone", flush_id: 0, audio_duration_ms: 1440 }, { type: "WordBoundaries", flush_id: 0, audio_start_ms: 0, words }, { type: "Termination", billed_characters: 20 }].map(event).join(": keepalive\n\n");
  afterEach(() => { vi.unstubAllGlobals(); });
  test("reads the answer of AssemblyAI, and asks again if it is too busy", async () => {
    const asked: RequestInit[] = [], answers = [new Response("{}", { status: 429, headers: { "retry-after": "0.01" } }), new Response(answer("AAAAAP7/", "AQD+/wIA"))];
    vi.stubGlobal("fetch", async (_: string, init: RequestInit) => { asked.push(init); return answers.shift(); });
    expect(await assembly("Hello there, friend.", "aai-hoyt", "a key")).toEqual({ pcm: Buffer.from("AAAAAP7/AQD+/wIA", "base64"), words: [265, 546, 845], characters: 20 });
    expect(asked.length).toBe(2); expect(JSON.parse(asked[1].body as string)).toMatchObject({ text: "Hello there, friend.", voice_id: "aai-hoyt", model_id: "assemblyai-tts-1-1", sample_rate: 24000 });
  });
  test("says so if AssemblyAI refuses", async () => {
    vi.stubGlobal("fetch", async () => new Response('{"code":"unauthorized"}', { status: 401 }));
    await expect(assembly("Hello.", "aai-hoyt", "a key")).rejects.toThrow("refused with 401");
  });
  test("cuts the silence off, and moves the words with it", () => {
    const pcm = Buffer.alloc(24 * 2 * 1000); for (let i = 24 * 300; i < 24 * 700; i++) pcm.writeInt16LE(i % 2 ? 4000 : -4000, i * 2); // a second, with a sound from 0.3 to 0.7
    const out = trimmed({ pcm, words: [300, 500] });
    expect(out.pcm.length / 48).toBeCloseTo(30 + 400 + 120, 0); expect(out.words).toEqual([30, 230]);
  });
  test.skipIf(!existsSync(book))("has a recording of each sentence, and no other files", () => {
    const { lines: recorded } = JSON.parse(readFileSync(book, "utf8")) as Teacher;
    expect(Object.keys(recorded).sort()).toEqual([...all].sort());
    expect(readdirSync(path("public/voice")).sort()).toEqual([...new Set(Object.values(recorded).map((l) => `${l.id}.mp3`))].sort());
    for (const [text, { ms, words }] of Object.entries(recorded)) {
      expect(ms, text).toBeGreaterThan(300); expect(ms, text).toBeLessThan(15_000);
      expect([0, text.split(" ").length], text).toContain(words.length); // none, if the voice counted its words in another way
      expect([...words].sort((a, b) => a - b), text).toEqual(words); expect(words.at(-1) ?? 0, text).toBeLessThan(ms);
    }
  });
});
