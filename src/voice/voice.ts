// The teacher's voice. It was recorded once (dev/voice.ts), so a visit costs nothing, and nothing about it goes to anybody. It is silent until somebody asks for it.
import { useCallback, useEffect, useRef, useState } from "react";

/** What was recorded: who speaks, and for every sentence its file, how long it is, and when each of its words begins. All in ms. */
export type Teacher = { by: string; voice: string; model: string; lines: Record<string, { id: string; ms: number; words: number[] }> };
const teacher = import.meta.glob<{ default: Teacher }>("./teacher.json")["./teacher.json"] as (() => Promise<{ default: Teacher }>) | undefined;
/** Whether there is a voice at all. Until dev/voice.ts has run there is none, and no button for it. */
export const recorded = !!teacher;

const NEARLY = 900; // ms. A sentence that is so close to its end is heard out before the next one.
const COMING = 2500; // ms that a sentence may need to get here. After that nobody waits for it.
/** A twentieth of a second of silence. A phone lets a page speak only if it began while somebody tapped, and the first sentence isn't here yet at that moment. */
export function silence() {
  const n = 400, b = new DataView(new ArrayBuffer(44 + n)), put = (at: number, s: string) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
  put(0, "RIFF"); b.setUint32(4, 36 + n, true); put(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); put(36, "data"); b.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([b.buffer], { type: "audio/wav" }));
}

/** Speaks `words` whenever they change, if there is a recording of them. `held`: the film is paused, or nobody is looking.
 *  `at` is the word that is being said, for the page to follow. `busy` says whether the teacher is still speaking, so that the film can wait for the end of a sentence. */
export function useVoice(words: string, held: boolean) {
  const spoken = useRef(0), [on, setOn] = useState(false), [lines, setLines] = useState<Teacher["lines"]>(), [at, setAt] = useState(-1);
  const sound = useRef<HTMLAudioElement>(undefined), files = useRef(new Map<string, Promise<string>>()), quiet = useRef(true), until = useRef(0), stopped = useRef(held); stopped.current = held; // `quiet`: the sentence is over, or it can't be heard. `until`: when it must be over, even on a device that plays nothing
  const file = useCallback((id: string) => {
    const known = files.current.get(id); if (known) return known;
    const it = fetch(`/voice/${id}.mp3`).then(async (r) => { if (!r.ok) throw new Error(`${r.status} for ${id}`); return URL.createObjectURL(await r.blob()); });
    files.current.set(id, it); it.catch(() => files.current.delete(id)); // next time it may work
    return it;
  }, []);
  const line = on ? lines?.[words] : undefined;

  const toggle = useCallback(() => {
    const s = sound.current ??= new Audio();
    if (on) { s.pause(); quiet.current = true; return setOn(false); }
    s.src = silence(); void s.play().catch(() => {});
    setOn(true); teacher!().then((t) => setLines(t.default.lines)).catch(() => setOn(false));
  }, [on]);

  // Everything else the teacher may say to this visitor, one file after the other, so that an answer comes at once.
  useEffect(() => {
    if (!on || !lines) return;
    let here = true; const touch = matchMedia("(pointer: coarse)").matches, others = touch ? /\b[Cc]lick\b/ : /\b[Tt]ap\b/;
    void (async () => { for (const [text, { id }] of Object.entries(lines)) if (here && !others.test(text)) await file(id).catch(() => {}); })();
    return () => { here = false; };
  }, [on, lines, file]);

  useEffect(() => {
    const s = sound.current; setAt(-1); quiet.current = !line; until.current = performance.now() + COMING; if (!s || !on) return;
    let here = true, id = 0, timer: ReturnType<typeof setTimeout>;
    const follow = () => { if (!here) return; const now = s.currentTime * 1000; setAt(line!.words.findLastIndex((w) => w <= now + 40)); if (!s.ended) id = requestAnimationFrame(follow); };
    const plays = async () => { spoken.current++; until.current = performance.now() + line!.ms * 1.3 + 1000; await s.play().catch(() => { if (here) quiet.current = true; }); };
    const speak = async () => {
      s.onended = null; s.pause(); if (!line) return;
      const from = await file(line.id).catch(() => undefined); if (!here) return;
      if (!from) return void (quiet.current = true);
      s.src = from; s.dataset.says = words; s.onended = () => { quiet.current = true; setAt(line.words.length); };
      if (!stopped.current) await plays();
      if (here) follow();
    };
    const rest = s.paused || !Number.isFinite(s.duration) ? 0 : (s.duration - s.currentTime) * 1000;
    if (rest > 0 && rest < NEARLY) timer = setTimeout(speak, rest + 80); else void speak();
    return () => { here = false; cancelAnimationFrame(id); clearTimeout(timer); };
  }, [on, line, words, file]);
  useEffect(() => { const s = sound.current; if (!s || quiet.current) return; if (held) s.pause(); else if (s.paused && s.dataset.says === words) { until.current = performance.now() + (s.duration - s.currentTime) * 1300 + 1000; void s.play().catch(() => { quiet.current = true; }); } }, [held, words]);
  useEffect(() => () => { sound.current?.pause(); for (const f of files.current.values()) void f.then((url) => URL.revokeObjectURL(url), () => {}); }, []);

  const busy = useCallback(() => !quiet.current && performance.now() < until.current, []);
  return { on, toggle, busy, spoken: () => spoken.current, at: line?.words.length ? at : undefined };
}
