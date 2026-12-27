// What the teacher says at this moment, by voice too, and the help for somebody who is stuck.
import { useEffect, useState, type ReactNode } from "react";
import { desk, type Noted, type Snag } from "../live/desk";
import { useVoice } from "../voice/voice";
import { phone } from "./excuses";
import type { Round } from "./Frame";
import type { Show } from "./useShow";
import { COMING, RECONNECT } from "./words";

const UNSURE = 6000, STUCK = 25_000; // ms without a word from the teacher before the page offers help, and before it offers to start again: until then that button would only lure people away from their computer

export type Talk = ReturnType<typeof useTalk>;
/** `words`: what goes before the lesson's own words, because the visitor is at something else. `alone`: that needs no computer. `snag`: where they can be stuck now.
 *  `skipped`: for someone who hasn't seen the film. `notes`: small print to its stages. `lines`: which line of the program's own `book` goes with a stage or a snag. */
export function useTalk<S extends string>(show: Show<S>, { words: theirs, alone, snag, tip, ring, skipped, nobody, notes, lines, book }: {
  words?: string; alone?: boolean; snag?: Snag; tip(at: Snag): string; ring(at: Snag): Round | undefined;
  skipped: string; nobody: string; notes: Record<string, string>; lines: Record<string, string>; book: string;
}) {
  const { mode, inside, over, slow, scene, none, busy, full, back, ending, say, step, doing, playing, seen, manual, age, turn } = show;
  const [asked, setAsked] = useState<{ at: Snag; under: string; ring?: Round } & Partial<Noted>>(); // they pressed "I'm stuck", while the teacher's words were those in `under`
  const usual = mode === "film" ? (slow ? "Threading the film…" : show.skipped ? skipped : scene.name === "leader" && none ? nobody : scene.say)
    : mode === "dropped" && !alone ? RECONNECT
    : mode === "waiting" && busy ? full
    : inside && back ? back
    : theirs ?? (mode === "waiting" ? COMING : over ? ending : say);
  const hint = asked && asked.at === snag && asked.under === usual ? asked : undefined, words = hint ? tip(hint.at) : usual;
  const [unsure, setUnsure] = useState(false), [stuck, setStuck] = useState(false);
  useEffect(() => { setUnsure(false); setStuck(false); const some = setTimeout(() => setUnsure(true), UNSURE), long = setTimeout(() => setStuck(true), STUCK); return () => { clearTimeout(some); clearTimeout(long); }; }, [mode, step, say, doing, theirs]);
  /** The teacher says it once more in other words, with a ring around the place, and Convex notes that this step isn't clear enough. */
  const unstick = () => {
    const at = snag!; show.touched.current = performance.now(); setAsked({ at, under: usual, ring: ring(at) });
    void desk.stuck(at, phone, mode === "recording").then((n) => { if (!n) return; if (n.noted) show.visit.current.noted = true; setAsked((a) => (a?.at === at ? { ...a, ...n } : a)); });
  };
  const voice = useVoice(words, (mode === "film" && !playing) || !seen); show.speaking.current = voice;
  // Whoever pauses or is stuck has the time for a line from the program's own manual, as Firecrawl found it (convex/firecrawl.ts).
  const read = hint?.at ?? (mode === "film" && !playing && !slow ? scene.name : undefined), it = read && manual?.lines.find((l) => l.step === lines[read]);
  const line: ReactNode = it ? <span className="manual"><a href={it.url} target="_blank" rel="noopener">{book}</a>: “{it.says}”</span> : undefined;
  const note = line ?? (hint ? undefined : mode === "film" && !slow ? notes[scene.name] : inside && !doing && age !== undefined && !turn?.pretend ? `Started ${age} seconds ago by Daytona. Handed to you by Convex.` : undefined);
  return { words, hint, snag, unsure, stuck, voice, line, note, unstick, clear: () => setAsked(undefined) };
}
