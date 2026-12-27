// Has the teacher's sentences spoken, once and for all. The page plays the finished files, so a visitor costs nothing, and nothing about a visitor goes to anybody.
// Usage: bun dev/voice.ts                 what is new or has changed. Needs ASSEMBLYAI_API_KEY in .env.local
//        bun dev/voice.ts aai-hoyt        everything in another voice, which the page keeps from then on
//        bun dev/voice.ts try aai-hoyt aai-darla     three sentences in each of these voices, to choose by ear. They go to spike/results/voices
//        PRETEND=1 bun dev/voice.ts       with this Mac's own voice, to build the page without a key. dev/online.ts refuses to publish that one
import { mkdir, readdir, rm } from "node:fs/promises";
import * as LIST from "../lessons/guest-list";
import { ownSay, SAY, SKIPPED, UNDONE, type Colour, type Place } from "../lessons/old-photo";
import { about, OWN } from "../src/photo/own/words";
import { coach, INSTEAD, MISSED, opening, reply, type Seen, type Step, tip } from "../src/photo/coach";
import * as list from "../src/list/coach";
import * as POSTER from "../lessons/poster";
import * as poster from "../src/poster/coach";
import { YOU, type State } from "../src/list/read";
import type { Pile } from "../src/poster/read";
import { words } from "../lessons/kit";
import { KITS } from "../lessons/shelf";
import * as SHARED from "../src/kit/words";
import { COMING, HERE, later, onItsWay, RECONNECT, TIME, WIPED, WRAP } from "../src/player/words";
import { HOLD, RETURNING, YOURS } from "../src/photo/rewind";
import type { Snag } from "../src/live/desk";
import type { Teacher } from "../src/voice/voice";

const FIRST = "aai-hoyt", MODEL = "assemblyai-tts-1-1", RATE = 24_000; // the voice until somebody chooses another, and samples a second
const BOOK = `${import.meta.dir}/../src/voice/teacher.json`, FILES = `${import.meta.dir}/../public/voice`, TRIED = `${import.meta.dir}/../spike/results/voices`;
const SPOKEN: Record<string, string> = { GIMP: "Gimp", NUTS: "nuts" }; // words that need another spelling to sound right

const STEPS: Step[] = ["click", "see", "drag", "ok", "undo", "old", "end", "lost"], COLOURS: Colour[] = ["pink", "white", "green", "other"], PLACES: (Place | undefined)[] = [undefined, "sail", "sky", "hull", "sea", "boat"];
const FLAGS = ["boxOpen", "reset", "clicked", "rested", "dragged", "moved", "hidden", "undone", "cancelled"] as const;
/** Everything the teacher may say. Most of it comes from asking the page's own teacher every question there is, so a new sentence can't be forgotten. */
export function lines() {
  const all = new Set<string>(), add = (...some: (string | undefined)[]) => { for (const s of some) if (s) all.add(s); };
  add(...Object.values(SAY));
  for (const phone of [false, true]) {
    add(SKIPPED(phone), opening(phone), onItsWay(phone), ...(["click", "drag", "ok", "undo", "own"] satisfies Snag[]).map((at) => tip(at, phone)));
    for (const step of STEPS) for (const colour of [undefined, ...COLOURS]) for (const place of PLACES) for (let n = 0; n < 1 << FLAGS.length; n++)
      add(coach(step, { colour, place, ...Object.fromEntries(FLAGS.map((f, i) => [f, !!(n & (1 << i))])) } as Seen, phone)?.say);
    for (const words of Object.values(OWN)) if (typeof words === "string") add(words); else if (words !== OWN.anew) add((words as (phone: boolean) => string)(phone));
    const tones = [[200, 90, 100], [150, 100, 105], [128, 128, 128], [200, 170, 60], [140, 130, 105], [80, 180, 100], [110, 135, 115], [70, 100, 200], [110, 115, 135], [130, 70, 190], [120, 108, 138]]; // each way a photo can lean, strong and weak
    for (const a of tones) for (const b of [...tones, ...tones.map((t) => t.map((v, c) => (v + a[c]) / 2))]) add(about(a, b, phone));
    add(later(INSTEAD(phone)));
  }
  for (const colour of COLOURS) for (const place of PLACES) add(reply(colour, place), colour === "white" ? `${reply(colour, place)} The real program did this when we filmed it.` : undefined);
  for (const white of [0.5, 1]) for (const stage of ["open Levels", "linear", "your turn"]) add(ownSay(stage, white));
  add(MISSED, ...UNDONE, RETURNING, HOLD, YOURS, OWN.anew("Time’s up."), OWN.anew("That computer is gone."));
  add(COMING, RECONNECT, HERE, TIME, WRAP, WIPED);
  // The lesson with the guest list. After the wrong button the nut allergy is Hana's, Grandma Rose's if the visitor's name comes before hers, or the visitor's own.
  const { SKIPPED: late, SAY: film } = LIST, { OPENING, WHOLE, FILMED, OTHER, ONCE_MORE, DARE, FIRST: first, PUT_BACK, TOO_FAR, GONE, NAME, WRITING, AGAIN, FAILED, EXCEL, PLACES: rows } = list;
  add(...Object.values(film), late, OPENING, WHOLE, `${WHOLE} ${FILMED}`, OTHER, ONCE_MORE, DARE, first, PUT_BACK, TOO_FAR, GONE, NAME, WRITING, AGAIN, FAILED, EXCEL, ...rows);
  for (const phone of [false, true]) {
    add(later(list.INSTEAD(phone)), list.MISSED(phone), list.letter(phone), ...(["choose", "arrow", "letter", "sort"] satisfies Snag[]).map((at) => list.tip(at, phone)));
    for (const step of ["choose", "apart", "arrow", "together", "letter", "sort", "placed", "gone"] satisfies list.Step[]) for (const state of ["start", "together", "apart", "unclear"] satisfies State[]) for (const nuts of ["Hana", "Grandma Rose", YOU]) for (let n = 0; n < 16; n++)
      add(list.coach(step, { state, nuts, asking: !!(n & 1), picked: !!(n & 2), you: !!(n & 4), rested: !!(n & 8), place: 3, names: ["Name", "Ada", YOU, "Ben"] }, phone)?.say);
  }
  // The lesson with the sail.
  { const { FRONT, BEHIND, PULL, STACKED, PUT_BACK, WRONG, GONE, WORD, WRITING, FAILED, YOURS, SAVING, LATE, SAVED, OUT } = poster; add(...Object.values(POSTER.SAY), POSTER.SKIPPED, FRONT, BEHIND, PULL, STACKED, PUT_BACK, WRONG, GONE, WORD, WRITING, FAILED, YOURS, SAVING, LATE, SAVED, OUT); }
  for (const phone of [false, true]) {
    add(poster.OPENING(phone), later(poster.INSTEAD(phone)), poster.MISSED(phone), poster.RECORDED(phone), poster.REDO(phone), ...(["lower", "pull", "raise"] satisfies Snag[]).map((at) => poster.tip(at, phone)));
    for (const step of ["lower", "behind", "pull", "there", "dare", "raise", "stacked", "yours", "gone"] satisfies poster.Step[]) for (const state of ["front", "behind", "under", "unclear"] satisfies Pile["state"][]) for (const share of [0.3, 1]) for (let n = 0; n < 32; n++)
      add(poster.coach(step, { state, share, edge: !!(n & 1), still: !!(n & 2), dragged: !!(n & 4), own: !!(n & 8), rested: !!(n & 16) }, phone)?.say);
  }
  // The lessons that are lists of screens. Everything they say stands in the list.
  add(SHARED.PUT_BACK, SHARED.GONE, SHARED.FAILED, SHARED.LATE);
  for (const k of KITS) for (const phone of [false, true]) {
    const w = (s?: string) => s && words(s, phone), { own, keep } = k;
    add(...Object.values(k.say), k.skipped, later(w(k.instead)!), w(k.missed), w(SHARED.UNLOADED), w(own?.ask), w(own?.writing), w(own?.done), w(keep?.saving), w(keep?.saved));
    for (const s of Object.values(k.scenes)) add(...s.say.map(w), w(s.again), w(s.tip));
    for (const { to } of k.scenes.start.ways ?? []) add(`${w(k.scenes[to].say[0])} ${SHARED.FILMED}`); // the first answer in the recording
  }
  return [...all];
}

/** Sentences that aren't the teacher's, but a piece of a lesson's own recording. */
const CUTS = Object.fromEntries(KITS.flatMap((k) => Object.entries(k.sound?.cuts ?? {}).map(([text, cut]) => [text, { ...cut, file: `${import.meta.dir}/../machine/${k.id}/tape.wav` }] as const)));
async function cutOut({ file, from, to, words }: (typeof CUTS)[string]): Promise<Sound> {
  const all = Buffer.from(await Bun.$`ffmpeg -hide_banner -loglevel error -i ${file} -ar ${RATE} -ac 1 -f s16le -`.arrayBuffer()), at = (s: number) => Math.round(s * RATE) * 2;
  return { pcm: Buffer.concat([Buffer.alloc(at(Math.max(0, -from))), all.subarray(at(Math.max(0, from)), at(to))]), words: words.map((w) => Math.round(w - from * 1000)) };
}

type Sound = { pcm: Buffer; words: number[] }; // 16-bit samples, and when each word begins, in ms
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** One sentence from AssemblyAI: https://www.assemblyai.com/docs/tts/api-reference/http-api/stream-speech-events */
export async function assembly(text: string, voice: string, key: string): Promise<Sound & { characters: number }> {
  for (let tries = 1; ; tries++) {
    const r = await fetch("https://tts.us.assemblyai.com/v1/speech/events", { method: "POST", headers: { Authorization: key, "Content-Type": "application/json" }, body: JSON.stringify({ text, voice_id: voice, model_id: MODEL, sample_rate: RATE }) });
    if ((r.status === 429 || r.status >= 500) && tries < 6) { await wait(1000 * (Number(r.headers.get("retry-after")) || 2 * tries)); continue; }
    if (!r.ok) throw new Error(`AssemblyAI refused with ${r.status}: ${(await r.text()).slice(0, 300)}`);
    const events = (await r.text()).split(/\r?\n\r?\n/).flatMap((e) => { const data = e.split(/\r?\n/).find((l) => l.startsWith("data:")); return data ? [JSON.parse(data.slice(5))] : []; });
    const end = events.at(-1); if (end?.type !== "Termination") { if (tries < 6) { await wait(2000 * tries); continue; } throw new Error(`AssemblyAI broke off: ${end?.message ?? "no end"}`); }
    return { pcm: Buffer.concat(events.filter((e) => e.type === "Audio").map((e) => Buffer.from(e.audio, "base64"))), words: events.filter((e) => e.type === "WordBoundaries").flatMap((e) => e.words.map((w: { start: number }) => w.start)), characters: end.billed_characters ?? text.length };
  }
}
/** The same from this Mac, with a guess at when each word begins. */
async function mac(text: string): Promise<Sound & { characters: number }> {
  const file = `${process.env.TMPDIR ?? "/tmp/"}your-turn-${crypto.randomUUID()}.wav`; await Bun.$`say -v ${"Daniel"} -o ${file} --file-format=WAVE --data-format=${`LEI16@${RATE}`} ${text}`.quiet();
  const wav = Buffer.from(await Bun.file(file).bytes()); await rm(file); const at = wav.indexOf("data") + 8, pcm = wav.subarray(at), ms = pcm.length / 2 / (RATE / 1000);
  let n = 0; return { pcm, words: text.split(" ").map((w) => { const begins = (ms * n) / text.length; n += w.length + 1; return Math.round(begins); }), characters: 0 };
}

/** Cuts the silence off both ends, so that the teacher speaks at once. */
export function trimmed({ pcm, words }: Sound): Sound {
  const n = pcm.length >> 1, loud = (i: number) => Math.abs(pcm.readInt16LE(i * 2)) > 260, before = RATE * 0.03, after = RATE * 0.12;
  let from = 0, to = n - 1; while (from < n && !loud(from)) from++; while (to > from && !loud(to)) to--;
  if (from >= to) throw new Error("there is nothing to hear");
  from = Math.max(0, Math.floor(from - before)); to = Math.min(n, Math.ceil(to + after));
  return { pcm: pcm.subarray(from * 2, to * 2), words: words.map((w) => Math.max(0, Math.round(w - from / (RATE / 1000)))) };
}
/** MP3, which every browser plays. A sentence is about 20 KB. */
async function mp3(pcm: Buffer, file: string) {
  const p = Bun.spawn(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "s16le", "-ar", `${RATE}`, "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "48k", "-map_metadata", "-1", file], { stdin: pcm, stderr: "pipe" });
  if (await p.exited) throw new Error(`ffmpeg: ${await new Response(p.stderr).text()}`);
}

if (import.meta.main) {
  const pretend = process.env.PRETEND === "1", key = process.env.ASSEMBLYAI_API_KEY ?? "", [first, ...others] = process.argv.slice(2);
  if (!pretend && !key) { console.error("There is no ASSEMBLYAI_API_KEY in .env.local yet. .env.local.example says how to get one. It is free, and needs no card."); process.exit(1); }
  const speak = async (text: string, voice: string) => { if (CUTS[text]) return { ...(await cutOut(CUTS[text])), characters: 0 }; const said = text.split(" ").map((w) => w.replace(/[A-Z]{3,}/, (x) => SPOKEN[x] ?? x)).join(" "), it = pretend ? await mac(said) : await assembly(said, voice, key); return { ...trimmed(it), characters: it.characters }; };
  if (first === "try") {
    await mkdir(TRIED, { recursive: true });
    for (const voice of others) {
      const parts = await Promise.all([SAY.photo, SAY.open, opening(false), "You did that. Fifty years of pink, gone."].map((t) => speak(t, voice))), pause = Buffer.alloc(RATE);
      await mp3(Buffer.concat(parts.flatMap((p) => [p.pcm, pause])), `${TRIED}/${voice}.mp3`); console.log(`spike/results/voices/${voice}.mp3`);
    }
    process.exit();
  }
  const old: Partial<Teacher> = await Bun.file(BOOK).json().catch(() => ({})), by = pretend ? "this Mac, only pretending" : "AssemblyAI", voice = pretend ? "Daniel" : first ?? (old.by === by ? old.voice : undefined) ?? FIRST;
  const book: Teacher = { by, voice, model: pretend ? "" : MODEL, lines: {} }, name = (text: string) => new Bun.CryptoHasher("sha256").update(`${by}/${voice}/${text}${CUTS[text] ? JSON.stringify([CUTS[text].from, CUTS[text].to, CUTS[text].words]) : ""}`).digest("hex").slice(0, 10), todo: string[] = [];
  await mkdir(FILES, { recursive: true });
  for (const text of lines()) { const was = old.lines?.[text]; if (was?.id === name(text) && (await Bun.file(`${FILES}/${was.id}.mp3`).exists())) book.lines[text] = was; else todo.push(text); }
  console.log(`${lines().length} sentences, ${todo.length} of them new for ${voice}.`);
  let characters = 0;
  // A free account may ask 50 times a minute.
  for (const text of todo) {
    const from = Date.now(), { pcm, words, characters: c } = await speak(text, voice), id = name(text); characters += c;
    if (words.length !== text.split(" ").length) console.log(`   its words don't line up, so the page won't follow them: ${text}`);
    await mp3(pcm, `${FILES}/${id}.mp3`); book.lines[text] = { id, ms: Math.round(pcm.length / 2 / (RATE / 1000)), words: words.length === text.split(" ").length ? words : [] };
    if (!pretend) await wait(Math.max(0, 1300 - (Date.now() - from)));
  }
  book.lines = Object.fromEntries(lines().map((t) => [t, book.lines[t]])); await Bun.write(BOOK, `${JSON.stringify(book, null, 1)}\n`);
  const kept = new Set(Object.values(book.lines).map((l) => `${l.id}.mp3`)); for (const f of await readdir(FILES)) if (/^[0-9a-f]{10}\.mp3$/.test(f) && !kept.has(f)) await rm(`${FILES}/${f}`); // sentences that nobody says any more
  const ms = Object.values(book.lines).reduce((s, l) => s + l.ms, 0), size = (await Promise.all([...kept].map(async (f) => Bun.file(`${FILES}/${f}`).size))).reduce((a, b) => a + b, 0);
  console.log(`Done: ${Math.round(ms / 1000)} seconds of speech, ${(size / 1e6).toFixed(1)} MB.${characters ? ` ${characters} characters, ${(characters * 0.0015).toFixed(1)} cents of the free credit.` : ""}`);
  process.exit();
}
