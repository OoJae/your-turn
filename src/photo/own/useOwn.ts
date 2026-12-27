// The visitor brings a photo of their own. The teacher repeats the lesson's steps on it in the real GIMP, the visitor makes the click, and GIMP saves it.
import { useCallback, useEffect, useRef, useState } from "react";
import { NEAR_OK, onCanvas, ownSay, ownStages, UNDO, within, type Spot, type Step } from "../../../lessons/old-photo";
import type { Pixels } from "../../live/compare";
import { Darkroom, type Said } from "./darkroom";
import { finished, fullSize, type Photo, prepare, type Saved } from "./photo";
import { about, beside, moved, OWN, tone } from "./words";

/** pick: choosing one. sending: on its way, or waiting for a computer. teaching: the hand is at work. yours: the visitor's click. */
export type At = "pick" | "sending" | "teaching" | "yours" | "saving" | "saved";
/** `reading`: the browser is still opening the file. `saved`: the last result, which may be of the photo before this one. `tried`: the visitor clicked on the photo. `changed`: that did something. `kept`: they pressed OK. `making`: the full size isn't ready yet. */
export type Own = { at?: At; say: string; photo?: Photo; reading?: boolean; saved?: Saved; tried?: boolean; changed?: boolean; kept?: boolean; making?: boolean };
/** What it needs from the page around it. The first six are about the visitor's computer, while they have one. */
export type Stage = {
  address(): string | undefined; screen(): Pixels | undefined; settled(moment: number): boolean; shows(moment: number): boolean; late(): number; open(): boolean; // `open`: whether the Levels box is. The rest as in live.ts
  phone: boolean; around?: number[]; // the grey that GIMP shows around a photo
  follow(stage: string, hand?: Said["hand"]): void; another(): void; saved(): void; // show the teacher's hand, ask for a fresh computer, tell Convex
  voice(): { on: boolean; busy(): boolean }; // the teacher's: whether it is switched on, and in the middle of a sentence
};
export type Click = { at: number; dragged: boolean; spot: Spot; by?: Spot; shape?: Pixels; slow?: boolean; told?: boolean; nothing?: boolean; tone?: number[]; until?: number }; // `by`: how far it went. `slow`: the teacher said that the answer is on its way. `nothing`: that it changed nothing. `tone`: the photo's colour at the answer, which may still be corrected `until` then.
type Tones = { bare?: number[]; first?: number[]; last?: number[]; held?: number[]; since: number; done: number; closed?: number; click?: Click; was?: number[]; quick?: boolean };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const UNTOUCHED = { tried: false, changed: false, kept: false }; // the visitor hasn't clicked on the photo in this computer
const QUIET = 500, CALM = 3000, LONGER = 5000; // ms without a change. Ms that the computer gets, on its own side of the line, before the teacher says that a click changed nothing: a busy one may need longer than usual. And ms in which GIMP may still go on drawing after an answer.

export function useOwn(around: Stage) {
  const [own, set] = useState<Own>({ say: "" }), now = useRef(own), stage = useRef(around), job = useRef(0), before = useRef<Own>({ say: "" });
  stage.current = around;
  const tones = useRef<Tones>({ since: 0, done: 0 }); // the photo's average colour: before the teacher's steps, after them, at the last look, before the box closed, and before the visitor's `click`. `quick`: they clicked on the photo and went on before the teacher could answer
  const start = useRef<number[]>(undefined), saving = useRef<Promise<void>>(undefined); // the same at the visitor's very first turn with this photo. And the photo that is just coming out of GIMP.
  const put = useCallback((news: Partial<Own>) => set(now.current = { ...now.current, ...news }), []);
  const look = () => { const s = stage.current.screen(); return s && stage.current.around && tone(s, stage.current.around); };

  /** Does something in the darkroom, twice if need be. `then` is what the page shows if it fails both times. */
  const inside = useCallback(async (work: (room: Darkroom, mine: () => boolean, tries: number) => Promise<void>, then: Partial<Own>) => {
    const me = ++job.current, mine = () => me === job.current;
    for (let tries = 0; mine(); tries++) {
      const address = stage.current.address(); if (!address) return; // the computer is gone, and the page says so
      const room = new Darkroom(address);
      try { return await work(room, mine, tries); } catch (e) {
        console.warn((e as Error).message);
        if (mine() && tries) return put(then);
        await wait(1500);
      } finally { room.close(); }
    }
  }, [put]);
  /** The teacher's hand opens the Levels box and sets it up, on whatever photo is open. `first`: what has to be undone before that, and `begun` hears when it is. True if nobody interrupted it. */
  const teach = useCallback(async (room: Darkroom, mine: () => boolean, white: number, first: Step[] = [], begun = () => {}) => {
    let name = ""; const t: Tones = tones.current = { since: 0, done: Infinity }, { brighter, "your turn": dropper, ...before } = ownStages(white);
    const work = (stages: Record<string, Step[]>) => room.job({ do: "play", stages }, undefined, ({ stage: next, hand }) => {
      if (next === "first") begun();
      if (!mine()) return;
      if (next) { name = next; const say = ownSay(name, white); if (say) put({ say }); }
      stage.current.follow(name, hand);
    });
    // Whoever listens hears every sentence to its end before the hand goes on, so then it is one stage at a time.
    const heard = async () => { while (mine() && stage.current.voice().busy()) await wait(100); };
    const play = async (stages: Record<string, Step[]>) => { for (const some of stage.current.voice().on ? Object.entries(stages).map(([k, v]) => ({ [k]: v })) : [stages]) { await heard(); if (mine()) await work(some); } };
    // On a slow line the picture lags behind, and so do the darkroom's words. Whatever has to be seen first, the hand waits for: the page looks at the photo as it was
    // before the teacher makes it brighter, and nobody can go on with a box that they don't see yet.
    const seen = async () => { const from = performance.now(); while (mine() && !stage.current.shows(from) && performance.now() - from < 15_000) await wait(100); };
    await play({ ...(first.length && { first }), ...before }); await seen(); if (!mine()) return false;
    t.bare = look();
    // And on a busy computer GIMP draws the brighter photo only seconds after the hand is done. The page knows how bright it must become, so it doesn't take that for the visitor's doing.
    const s = stage.current.screen(), { around } = stage.current, goal = brighter && s && around && tone(s, around, white), { bare } = t;
    const drawn = async () => {
      const sum = (c: number[]) => c[0] + c[1] + c[2], from = performance.now(); let last: number[] | undefined, since = from; if (!goal || !bare) return;
      for (let time = from; mine() && time - from < 8000; time = performance.now()) {
        const is = look(); if (is && (!last || moved(last, is) > 0.4)) { last = is; since = time; }
        if (is && time - since > 300 && sum(is) - sum(bare) >= 0.95 * (sum(goal) - sum(bare)) - 3) return; // GIMP makes it a little brighter than this forecast, never darker
        await wait(100);
      }
    };
    await play({ ...(brighter && { brighter }), "your turn": dropper }); await seen(); await drawn(); await heard(); t.done = performance.now();
    return mine();
  }, [put]);
  const yours = useCallback(() => put({ at: "yours", say: OWN.yours(stage.current.phone) }), [put]);

  /** The photo goes to the computer, and the teacher begins. */
  const send = useCallback((say = OWN.sending) => {
    const { photo } = now.current; if (!photo) return;
    return inside(async (room, mine) => {
      put({ at: "sending", say, ...UNTOUCHED }); start.current = undefined;
      await room.job({ do: "open" }, photo.small, ({ fresh }) => { if (fresh && mine()) put({ say: OWN.fresh }); });
      if (!mine()) return;
      put({ at: "teaching" });
      if (await teach(room, mine, photo.white)) yours();
    }, { at: "pick", say: OWN.failed });
  }, [inside, put, teach, yours]);
  /** The teacher sets the box up once more. `first`: what has to be undone before that. A second try undoes it only if the first one didn't get that far. */
  const redo = useCallback((say = OWN.back, first = UNDO) => inside(async (room, mine) => {
    put({ at: "teaching", say, ...UNTOUCHED });
    if (await teach(room, mine, now.current.photo!.white, first, () => { first = []; })) yours();
  }, { at: "pick", say: OWN.failed }), [inside, put, teach, yours]);
  /** The same for the lesson's own photo, if the visitor closed the box too early. Says whether it worked. */
  const reopen = useCallback(async (say: string, white: number, first: Step[]) => {
    let done = false;
    await inside(async (room, mine) => { put({ at: "teaching", say }); done = await teach(room, mine, white, first, () => { first = []; }); if (done) put({ at: undefined }); }, { at: undefined });
    return done;
  }, [inside, put, teach]);

  const pick = useCallback(() => { job.current++; before.current = now.current; put({ at: "pick", say: OWN.pick }); }, [put]);
  /** From choosing back to where the visitor was. The hand can't go on in the middle of its work, so it begins again. */
  const back = useCallback(() => { const { at, say } = before.current; if (at === "sending" || at === "teaching") void send(); else put({ at, say }); }, [put, send]);
  /** Goes on with the photo in a fresh computer. */
  const next = useCallback(() => { put({ at: "sending", say: OWN.computer }); stage.current.another(); }, [put]);
  const take = useCallback(async (file: Blob, name: string) => {
    const last = job.current; put({ at: "sending", reading: true, say: stage.current.address() ? OWN.sending : OWN.computer });
    await saving.current; if (last !== job.current) return put({ reading: false });
    const me = ++job.current, photo = await prepare(file, name).catch((e: Error) => { console.warn(e.message); return undefined; });
    if (me !== job.current) return put({ reading: false });
    if (!photo) return put({ at: "pick", reading: false, say: OWN.unreadable });
    put({ photo, reading: false }); before.current = { say: "" };
    if (stage.current.address()) return send();
    next();
  }, [next, put, send]);
  /** GIMP saves the photo. `late`: nobody asked for it, but the time is nearly up. Whoever is choosing another photo at that moment isn't disturbed. */
  const save = useCallback((late = false) => {
    const { photo, at } = now.current, quietly = at === "pick"; if (!photo || (quietly && saving.current)) return;
    const work = inside(async (room, mine) => {
      if (!quietly) put({ at: "saving", say: late ? OWN.late : OWN.saving });
      const { body } = await room.job({ do: "save" }); if (!mine()) return;
      const { curve, ...saved } = await finished(photo, body!); if (!mine()) return;
      if (now.current.saved?.of !== photo) stage.current.saved(); // each photo counts once
      put({ ...(!quietly && { at: "saved", say: OWN.saved }), saved, making: !!curve });
      const large = curve && (await fullSize(photo, curve, stage.current.phone).catch((e: Error) => { console.warn(e.message); return undefined; }));
      if (now.current.saved === saved) put({ making: false, saved: { ...saved, ...(large && { ...large, link: URL.createObjectURL(large.full) }) } }); // also if the visitor has gone on in the meantime
    }, quietly ? {} : { at: "yours", say: OWN.failed });
    saving.current = work; void work.finally(() => { if (saving.current === work) saving.current = undefined; });
  }, [inside, put]);

  /** Looks at the screen again and again, and lets the teacher answer once GIMP is done drawing. Says whether the answer to a click is late. */
  const watch = useCallback((p?: Click) => {
    const t = tones.current, is = look(), time = performance.now(), { settled, shows, late, open, phone } = stage.current; if (now.current.at !== "yours" || !is) return false;
    if (p && p.at < t.done) p = undefined; // that was before the visitor's turn
    if (!t.last || moved(t.last, is) > 0.4) t.since = time;
    t.last = is;
    if (p && p !== t.click) { // two quick clicks get one answer: what they did together
      if (!t.click || t.click.told || t.click.dragged) t.was = p.shape && tone(p.shape, stage.current.around!); else t.quick ||= onCanvas(t.click.spot);
      t.click = p;
    }
    const was = p && t.was;
    if (!t.first && (was || settled(t.done))) {
      t.first = was ?? is;
      if (!was) { if (start.current && moved(start.current, is) > 3) return void send(OWN.again), false; start.current ??= is; } // the visitor did more in GIMP than one undo takes back
    }
    if (!t.first || !t.bare) return false;
    const quiet = time - t.since > QUIET, bare = moved(is, t.bare) < 1.5, bright = moved(t.first, t.bare) >= 2;
    if (!open()) {
      t.closed ??= time;
      const ok = !!p && within(p.spot, NEAR_OK), same = moved(is, t.held ?? is) < 2; // then nothing changes any more. Without OK the photo loses its colours, bit by bit, and on a busy computer not at once.
      if (now.current.kept) { if (bare && quiet && moved(t.held ?? is, t.bare) >= 2) void redo(time - t.closed < 6000 ? OWN.closed : OWN.back, []); return false; } // it wasn't OK after all, or they pressed Undo in GIMP
      if (!quiet || !settled(t.closed - (ok || bare ? 900 : 0)) || (!ok && !bare && moved(is, t.held ?? is) >= 1.5 && time - t.since < 1500)) return !!p?.slow;
      if ((bare || moved(is, t.first) < 2) && !(ok && same && (now.current.tried || t.quick))) void redo(OWN.closed, bare ? [] : UNDO); // a grey photo stays as it is, whatever they click. They may keep it all the same.
      else put({ kept: true, tried: true, changed: true, say: OWN.kept });
      return false;
    }
    t.closed = undefined; t.held = is;
    const changed = !!was && moved(was, is) >= 2, across = !!p?.by && onCanvas(p.spot) && onCanvas([p.spot[0] - p.by[0], p.spot[1] - p.by[1]]); // the dropper picks colours all the way, so a drag across the photo is a click
    if (!p || !was || (p.dragged && !(across && changed))) return false;
    if (p.told && !(quiet && moved(p.tone!, is) > 1 && (p.nothing || time < p.until!))) return false; // a change counts, however late it comes
    if (!p.told && !(quiet && settled(p.at) && (changed || shows(p.at + CALM)))) return (p.slow ||= Math.min(time - p.at, late()) > 1500); // until there is an answer. A quiet moment alone proves nothing: GIMP draws in pieces, with pauses between them.
    p.until ??= time + LONGER; p.told = true; p.tone = is; p.nothing = !changed;
    if (bare && bright) void redo(OWN.reset, []);
    else if (!changed && beside(p.shape!, p.spot, stage.current.around!)) put({ say: OWN.beside(phone) });
    else if (onCanvas(p.spot) || t.quick) { t.quick = false; put({ say: about(was, is, phone), tried: true, changed: moved(is, t.first) >= 2 }); } // two quick clicks: the one on the photo gets its answer, even if GIMP was too busy for the other
    else if (changed) put({ tried: true, changed: moved(is, t.first) >= 2 });
    return false;
  }, [put, redo, send]);

  /** The computer is gone. A photo that is saved stays on the page, and one that isn't can go on in the next computer. `anew`: whoever is choosing one hears this, and goes on choosing. */
  const over = useCallback((anew?: string) => {
    const { at, reading } = now.current;
    if (at === "sending" && reading && anew) return put({ ...UNTOUCHED, say: OWN.computer }); // they have only just chosen it, and `take` asks for another computer
    job.current++;
    if (at === "pick" && anew) { if (before.current.at !== "saved") before.current = { say: "" }; put({ ...UNTOUCHED, say: anew }); } else put({ ...UNTOUCHED, ...(at !== "saved" && { at: undefined }) });
  }, [put]);
  const leave = useCallback(() => { job.current++; put({ ...UNTOUCHED, at: undefined }); }, [put]);
  const { photo, saved: { after, link } = {} } = own;
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  useEffect(() => () => { if (after) URL.revokeObjectURL(after); }, [after]);
  useEffect(() => () => { if (link && link !== after) URL.revokeObjectURL(link); }, [link, after]);
  return { ...own, now, pick, back, take, send, next, redo, reopen, save, watch, over, leave };
}
