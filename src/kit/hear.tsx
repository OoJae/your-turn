// Gives the program its sound. A cloud computer has no loudspeaker, so the page looks where the playhead is, and plays the same thing from the same place.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Box, Sound } from "../../lessons/kit";
import { silence } from "../voice/voice";

const HALTED = 700, NEARLY = 0.97; // ms without a step of the playhead before the page falls silent, too. And from where on it counts as heard to the end
/** What plays, and where to get it. `spoken`: it is the tape with the known words. */
export type Track = { get(): Promise<Blob>; hush: string; spoken: boolean; done(): void };

/** `on`: whether the program plays, or the page by itself. `words`: what is said at this moment. */
export function useHear(sound: Sound | undefined) {
  const player = useRef<HTMLAudioElement>(undefined), needle = useRef(0), run = useRef(0), [on, setOn] = useState<"page" | "program">(), now = useRef(on), [words, setWords] = useState<string>(), url = useRef("");
  const head = useRef<{ at: number; since: number }>(undefined), far = useRef(0), track = useRef<Track>(undefined), ready = useRef(false);
  const put = useCallback((by?: "page" | "program") => { now.current = by; setOn(by); }, []);
  /** A phone lets a page make a sound only if it began while somebody pressed something. */
  const wake = useCallback(() => { if (player.current) return; const s = player.current = new Audio(); s.src = silence(); void s.play().catch(() => {}); }, []);
  const stop = useCallback(() => { run.current++; ready.current = false; if (now.current) player.current?.pause(); head.current = undefined; far.current = 0; put(); setWords(undefined); }, [put]);
  const tell = (share: number) => { const t = track.current; if (!t || !sound) return; setWords(t.spoken ? sound.says.findLast(([from]) => from <= share * sound.seconds)?.[1] || t.hush : t.hush); };
  /** `at`: where to begin, once it is here. */
  const start = async (by: "page" | "program", it: Track, at: () => number) => {
    const me = ++run.current; ready.current = false; track.current = it; wake(); player.current!.pause(); put(by); needle.current = at(); tell(at());
    const s = player.current!, data = await it.get().catch((e: Error) => { console.warn(e.message); return undefined; }); if (me !== run.current) return;
    if (!data) { if (by === "page") stop(); return; } // the program goes on playing, and its words can still be read
    URL.revokeObjectURL(url.current); s.onended = null; s.src = url.current = URL.createObjectURL(data);
    await new Promise((ok) => { s.onloadedmetadata = ok; s.onerror = ok; }); if (me !== run.current || !Number.isFinite(s.duration)) return;
    s.dataset.plays = by; s.currentTime = Math.min(at(), 0.999) * s.duration; ready.current = true;
    if (by === "page") { s.onended = () => { if (me === run.current) { stop(); it.done(); } }; const follow = () => { if (me !== run.current) return; needle.current = s.currentTime / s.duration; tell(needle.current); requestAnimationFrame(follow); }; follow(); }
    await s.play().catch(() => { if (me === run.current && by === "page") stop(); });
  };
  /** The page plays it, whatever the program does. */
  const play = (it: Track) => { wake(); void start("page", it, () => 0); };
  /** Hears five times a second where the program's playhead is. */
  const follow = (at: number | undefined, it: () => Track | undefined) => {
    if (now.current === "page") return;
    const t = performance.now(), s = player.current, before = head.current;
    if (at === undefined) { if (now.current !== "program") { head.current = undefined; return; } const { current: heard } = track, whole = far.current > NEARLY; stop(); if (whole) heard?.done(); return; }
    if (!before || before.at !== at) head.current = { at, since: t };
    if (now.current !== "program") { const next = before && before.at !== at ? it() : undefined; if (next) { far.current = at; void start("program", next, () => head.current?.at ?? at); } return; }
    if (before && at < before.at - 0.02 && s && ready.current) s.currentTime = at * s.duration; // it began again
    far.current = Math.max(before && at < before.at ? 0 : far.current, at); tell(at);
    if (!s || !ready.current) return;
    if (t - head.current!.since > HALTED) { if (!s.paused) s.pause(); } else if (s.paused && !s.ended) { s.currentTime = at * s.duration; void s.play().catch(() => {}); }
  };
  useEffect(() => () => { run.current++; player.current?.pause(); URL.revokeObjectURL(url.current); }, []);
  return { on, now, words, needle, wake, play, follow, stop };
}
/** While the page plays by itself, it shows where. The program has a playhead of its own. */
export function Needle({ track: { x, y, w, h }, at }: { track: Box; at: RefObject<number> }) {
  const line = useRef<SVGLineElement>(null);
  useEffect(() => { let id = 0; const move = () => { line.current?.setAttribute("transform", `translate(${(x + at.current * w).toFixed(1)} 0)`); id = requestAnimationFrame(move); }; move(); return () => cancelAnimationFrame(id); }, [x, w, at]);
  return <svg className="needle" viewBox="0 0 1280 720" aria-hidden="true"><line ref={line} y1={y - 20} y2={y + h} /></svg>;
}
