// What every lesson has in common: the film's clock, the computer that arrives in time for its end, the line, a friend who helps, and what Convex hears of it all.
// What is taught, and how the teacher answers, is the lesson's own part (src/photo, src/list).
import { useCallback, useEffect, useRef, useState } from "react";
import type { Spot } from "../../lessons/old-photo";
import type { Hand as FriendsHand } from "../friend/together";
import { useFriend } from "../friend/useFriend";
import type { Pixels } from "../live/compare";
import { type Clicks, desk, type House, type Manual, type Mark, type Turn, usedUp } from "../live/desk";
import { Live } from "../live/live";
import type { Visit } from "../credits/Credits";
import { AWAY, blind, GONE, LOST, phone, sorry, tally } from "./excuses";
import type { Film } from "./film";
import { HERE, later, WIPED, WRAP } from "./words";

export type Mode = "film" | "waiting" | "live" | "dropped" | "recording" | "over";
export type Beat = { name: string; say: string; from: number; seconds: number; stage: number };
/** A click or a drag that has just ended. `by`: how far it went. `shape`: the screen when it began. */
export type Press = { at: number; dragged: boolean; spot: Spot; by?: Spot; shape?: Pixels };
/** The lesson's own part. The page asks it about everything that isn't the same in every lesson. */
export type Part<S extends string> = {
  /** The step with which a turn begins, the teacher's words for it, and what to do in the recording while there is no computer. */
  first: S; opening: string; instead: string;
  /** What the message to a friend says. */
  plea: string;
  /** The left edge of what a phone shows, by stage of the film or by step. "first": before the visitor has done anything. */
  looks: Record<string, number> & { first: number };
  /** When the film draws its ring. */
  ring?: { stage: string; from: number; to: number };
  /** What the visitor is at, if that isn't one of the lesson's steps, and whether it shows what everyone did. `needs`: only a computer will do, so there is no use for the recording. */
  doing?: string; wall?: boolean; needs(): boolean;
  /** Whether the visitor's mouse goes to the computer now, whether the computer is at work for them, and for how many ms they may be quiet before their time stops growing. */
  touch(): boolean; busy(): boolean; quiet(): number;
  /** The computer is theirs. The lesson begins with its first step, unless this names another one. `then` comes last. */
  begin(): { step: S; say: string; then(): void } | undefined;
  /** What the computer shows now, five times a second. `seconds`: how much time is left. */
  see(live: Live, now: Pixels, seconds: number): void;
  pressed(p: Press): void;
  /** The small target that somebody's thumb must have meant. */
  snap(spot: Spot): Spot | undefined;
  /** The line broke. What the page says until it is back, if that isn't obvious. */
  dropped(): string;
  /** The computer is gone. `more`: there would be another one. `late`: its time was up. */
  over(more: boolean, late: boolean): void;
  /** The visitor goes back to the film, or away. */
  leave(): void;
};

const AHEAD = 14, PATIENCE = 8, LONGER = 25; export const SKIP = 8; // seconds: ask for the computer this long before it is needed, wait this long before offering the recording, or this long for whoever has no use for one, and show this much of the film to someone who skips it
const BEAT = 12, SOON = 3; // seconds between two signs of life, and while a computer is starting: a line that goes silent then must be noticed in time
export const LEADER = 4; // seconds, enough to read what is about to happen
const PENDING: Turn = { state: "line", tries: 0, pretend: false };
const reading = (say = "") => Math.max(2.4, say.split(" ").length * 0.3 + 1);
export const spotIn = (box: Element, e: { clientX: number; clientY: number }): Spot => { const r = box.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1280, ((e.clientY - r.top) / r.height) * 720]; };

/** The film with the teacher's words. A countdown and a title `card` come first. */
export function plan(film: Film, say: Record<string, string>, card: string): Beat[] {
  let from = 0;
  const beat = (name: string, seconds: number, stage: number) => { const b = { name, say: say[name] ?? "", from, seconds, stage }; from += seconds; return b; };
  return [beat("leader", LEADER, -1), beat(card, reading(say[card]) + 1, -1), ...film.stages.map((s, i) => beat(s.name, Math.max(s.seconds, reading(say[s.name])), i))];
}

export type Show<S extends string> = ReturnType<typeof useShow<S>>;
export function useShow<S extends string>(film: Film, beats: Beat[], part: Part<S>) {
  const lesson = useRef(part); lesson.current = part;
  const length = beats.at(-1)!.from + beats.at(-1)!.seconds;
  const [mode, setMode] = useState<Mode>("film"), [playing, setPlaying] = useState(true), [scene, setScene] = useState(beats[0]), [skipped, setSkipped] = useState(false), [last, setLast] = useState(false); // `last`: only the seconds are left that nobody can skip
  const [step, setStep] = useState<S>(part.first), [say, setSay] = useState(part.opening), [turn, setTurn] = useState<Turn>(), [turns, setTurns] = useState(() => (usedUp() ? 0 : undefined)), [ready, setReady] = useState(false), [left, setLeft] = useState(0), [age, setAge] = useState<number>(), [ending, setEnding] = useState("");
  const screen = useRef<HTMLDivElement>(null), hand = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), liveHost = useRef<HTMLDivElement>(null);
  const [house, setHouse] = useState<House | null>(null), [clicks, setClicks] = useState<Clicks | null>(), [mine, setMine] = useState<Mark[]>([]), [sea, setSea] = useState(false); // `sea`: what everyone did stands on the picture
  const time = useRef(0), live = useRef<Live>(undefined), current = useRef<Turn>(undefined), stepNow = useRef<S>(step), modeNow = useRef<Mode>("film");
  const unsent = useRef<Mark[]>([]), touched = useRef(0), waiting = useRef(0), born = useRef(0);
  const visit = useRef<Visit & { from?: number }>({ seconds: 0, bytes: 0 }); // for the end credits
  const [back, setBack] = useState(""), [keys, setKeys] = useState(""), [ringed, setRinged] = useState(false), [slow, setSlow] = useState(false), [answered, setAnswered] = useState(false); // `back`: words that go before all others, because the computer is still at work. `answered`: they clicked in the recording
  const [dry, setDry] = useState(false); // the last time we asked, today's free computers were used up
  const more = turns !== 0 && !dry && !blind, moreNow = useRef(more); // whether there would be a computer for another go
  const paused = useRef(false); paused.current = !playing;
  const speaking = useRef<{ on: boolean; busy(): boolean }>({ on: false, busy: () => false }); // the teacher's voice: whether it is switched on, and in the middle of a sentence
  const [manual, setManual] = useState<Manual | null>(null);
  useEffect(() => { let here = true; void desk.manual().then((m) => { if (here) setManual(m); }); return () => { here = false; }; }, []);
  modeNow.current = mode; stepNow.current = step; moreNow.current = more;
  useEffect(() => { if (turns !== undefined) usedUp(turns === 0); }, [turns]);

  const hangUp = useCallback(() => {
    const l = live.current; live.current = undefined; setReady(false);
    if (l) { visit.current.bytes += l.bytes; l.close(); }
  }, []);
  const giveBack = useCallback(() => { hangUp(); desk.leave(); current.current = undefined; setTurn(undefined); }, [hangUp]);

  /** Asks for a computer, and connects to it out of sight once there is one. */
  const ask = useCallback(() => {
    let at: string | undefined;
    if (blind) return setTurn(current.current = { ...PENDING, state: "over", why: "blind" });
    desk.ask(film.lesson, (t) => {
      current.current = t; setTurn(t);
      if (t.left !== undefined) setTurns(t.left + (visit.current.from || t.why === "used" ? 0 : 1)); // a turn counts once the visitor is in the computer
      if (t.state === "ready") setDry(false); else if (t.why === "spent" || t.why === "gone") setDry(true);
      if (t.address === at) return;
      at = t.address; hangUp();
      if (!at) return;
      born.current = Date.now() - (t.took ?? 0);
      const l = live.current = new Live(liveHost.current!), address = at;
      const open = () => l.open(address, () => film.last).then(() => {
        if (live.current !== l) return;
        l.onend = () => { l.onend = () => {}; setReady(false); void open(); }; // it broke while the film still plays, or a phone was put away: connect and check again
        setReady(true);
      }, (e: Error) => { console.warn(e.message); if (live.current === l) desk.bad(); });
      void open();
    });
  }, [film, hangUp]);

  /** On a phone, brings a place on the computer's screen into sight. It only moves if that place is near the edge or out of sight. `low`: down to the lower edge, so that a thumb has room below it. Below 0 it shows the whole screen, small as it is then. */
  const shown = useRef(part.looks.first), sight = useRef(1280), close = useRef<number>(undefined); // the left edge of what is in sight, and how much of the screen's 1280 dots that is
  useEffect(() => {
    const s = screen.current!, gate = s.parentElement!, watcher = new ResizeObserver(() => { sight.current = Math.min(1280, (1280 * gate.clientWidth) / s.clientWidth); if (!("whole" in s.dataset)) close.current = sight.current; });
    watcher.observe(gate); watcher.observe(s);
    return () => watcher.disconnect();
  }, []);
  const look = useCallback((x: number, exactly = false, low = false) => {
    screen.current?.style.setProperty("--low", low ? "1" : "0");
    if (x < 0) { if (screen.current) screen.current.dataset.whole = ""; shown.current = 0; return; }
    const far = screen.current && "whole" in screen.current.dataset; if (far) delete screen.current!.dataset.whole;
    if (!exactly && !far && x > shown.current + 90 && x < shown.current + sight.current - 90) return;
    shown.current = Math.max(0, Math.min(1280 - (far ? (close.current ?? 0) : sight.current), exactly ? x : x - sight.current / 2)); screen.current?.style.setProperty("--look", String(shown.current));
  }, []);
  /** Shows the teacher's hand where it is in this stage. */
  const point = useCallback((stage: string, h?: { x: number; y: number; down: boolean }) => {
    const { looks } = lesson.current;
    if (stage in looks) look(looks[stage], true); else if (h) look(h.x);
    const at = hand.current; if (!at) return;
    at.style.opacity = h ? "1" : "0";
    if (h) { at.style.left = `${h.x / 12.8}%`; at.style.top = `${h.y / 7.2}%`; at.dataset.down = String(h.down); }
  }, [look]);

  // A friend who came through a link. If they may click, their hand goes the way of the visitor's own mouse, and the teacher answers it.
  const theirHand = useRef<(h: FriendsHand) => void>(() => {});
  const mate = useFriend({ turn: turn?.id, on: mode === "live" || mode === "dropped", phone, plea: part.plea, did: (h) => theirHand.current(h), points: ({ x }) => { touched.current = performance.now(); look(x); } });
  const mateNow = useRef(mate); mateNow.current = mate;

  /** Tells Convex the visitor is still here, and what they did. */
  const beat = useCallback(() => {
    const t = current.current, { doing, busy, quiet } = lesson.current, inside = modeNow.current === "live";
    if (!t || t.state === "over" || (modeNow.current === "film" && (paused.current || document.hidden))) return; // nobody is watching, so the computer may go to somebody else
    desk.still(!inside ? modeNow.current : doing ?? stepNow.current, inside && (busy() || mateNow.current.waits() || performance.now() - touched.current < quiet()), unsent.current.splice(0));
  }, []);
  /** Something that everybody will see: one more dot, or one more in a count. `show`: on this page at once. */
  const mark = useCallback((m: Mark, show = true) => { unsent.current.push(m); if (show) setMine((all) => [...all, m]); beat(); }, [beat]);
  useEffect(() => { if (mode === "live") beat(); }, [mode, beat]); // Convex counts the turn from here on
  const together = !!mate.friend; useEffect(() => { if (together) beat(); }, [together, step, mode, part.doing, beat]); // the friend's page says what the visitor has to do
  const starting = turn?.state === "asked" || turn?.state === "starting";
  useEffect(() => { const id = setInterval(beat, (starting ? SOON : BEAT) * 1000); return () => clearInterval(id); }, [beat, starting]);
  // A page asks only for the news that it shows, and for none in the background: Convex's free plan counts every update.
  const [seen, setSeen] = useState(!document.hidden);
  useEffect(() => { const look = () => setSeen(!document.hidden); document.addEventListener("visibilitychange", look); return () => document.removeEventListener("visibilitychange", look); }, []);
  const inLine = !!turn?.id && turn.state === "line", showsHouse = seen && (mode === "film" || inLine), showsSea = seen && (mine.length > 0 || mode === "over" || !!part.wall);
  useEffect(() => (showsHouse ? desk.house(setHouse) : undefined), [showsHouse]);
  useEffect(() => (showsSea ? desk.sea(setClicks) : undefined), [showsSea]);

  /** Draws one moment of the film. False if it hasn't arrived that far. */
  const draw = useCallback((when: number) => {
    const t = Math.min(when, length - 0.001), b = beats.find((x) => t < x.from + x.seconds)!, { ring } = lesson.current;
    if (b.stage >= 0 ? !film.show(b.stage, t - b.from) : !film.show(0, 0) && b.name !== "leader") return false;
    setScene(b); setLast(t >= length - SKIP);
    if (bar.current) bar.current.style.transform = `scaleX(${t / length})`;
    setKeys((b.stage >= 0 && film.keys(b.stage, t - b.from)) || "");
    setRinged(b.name === ring?.stage && t - b.from > ring.from && t - b.from < ring.to);
    if (b.stage < 0) hand.current?.style.setProperty("opacity", "0"); else point(b.name, film.hand(b.stage, t - b.from));
    return true;
  }, [beats, film, length, point]);

  // The film's clock.
  useEffect(() => { screen.current!.prepend(film.canvas); return () => film.canvas.remove(); }, [film]);
  useEffect(() => {
    if (mode !== "film") return;
    let before = performance.now(), id = 0, stuck = 0; const ends = (t: number) => { const b = beats.find((b) => t < b.from + b.seconds) ?? beats.at(-1)!; return b.from + b.seconds; };
    const tick = (now: number) => {
      let passed = playing ? Math.min(0.1, (now - before) / 1000) : 0; before = now;
      if (speaking.current.busy() && time.current + passed >= ends(time.current)) passed = 0; // nobody cuts the teacher short
      if (!draw(time.current + passed)) { stuck ||= now; setSlow(now - stuck > 500); id = requestAnimationFrame(tick); return; } // the film waits until the rest has arrived
      stuck = 0; setSlow(false); time.current += passed;
      if (!playing) return;
      // Also asks again if the film was paused for so long that the computer went to someone else.
      if (time.current > length - AHEAD && (!current.current || (current.current.state === "over" && ["time", "left"].includes(current.current.why!)))) { current.current = PENDING; ask(); }
      if (time.current >= length) { waiting.current = now; setMode("waiting"); } else id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [mode, playing, draw, ask, film, length, beats]);

  /** The visit is over. What is left on the picture: what everyone did, or the credits after a visit that went well. */
  const finish = useCallback((words: string, well = false) => {
    const v = visit.current; if (v.from) { v.seconds = (Date.now() - v.from) / 1000; v.from = undefined; }
    setEnding(words); setSea(!well); setMode("over"); lesson.current.over(moreNow.current, words === GONE.time); giveBack();
  }, [giveBack]);
  const dropped = useCallback(async () => {
    const t = current.current, l = live.current;
    if (!t?.address || !l) return;
    if (t.endsAt! - Date.now() < 3000) return finish(GONE.time!, true);
    setBack(lesson.current.dropped()); setMode("dropped");
    if (await l.rejoin(t.address)) setMode((m) => (m === "dropped" ? "live" : m));
    else if (live.current === l) finish(LOST);
  }, [finish]);
  const begin = useCallback(() => {
    const t = current.current!, now = Date.now(), { first, opening } = lesson.current, other = lesson.current.begin();
    visit.current = { ...visit.current, number: t.number, took: t.took, pretend: t.pretend, from: now };
    live.current?.handOver(); live.current!.onend = () => void dropped();
    if (t.left !== undefined) setTurns(t.left);
    setBack(""); setStep(other?.step ?? first); setSay(other?.say ?? opening); setLeft((t.endsAt! - now) / 1000); setAge(other ? undefined : Math.round((now - born.current) / 1000)); setMode("live");
    if (!live.current!.up) void dropped(); // it broke in this very moment
    other?.then();
  }, [dropped]);
  useEffect(() => { if (mode !== "live" || age === undefined) return; const id = setTimeout(() => setAge(undefined), 12_000); return () => clearTimeout(id); }, [mode, age]);
  const record = useCallback((words: string) => { setStep(lesson.current.first); setSay(words); setAnswered(false); setMode("recording"); }, []);
  // Everyone passes through the line, most of them in a moment, on a slow connection in two or three seconds. Only someone still in it after that hears about it.
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!inLine) return setBusy(false); const id = setTimeout(() => setBusy(true), 4000); return () => clearTimeout(id); }, [inLine]);
  const place = inLine && busy && house ? house.line.indexOf(turn!.id!) + 1 : 0, full = `Every computer is busy. ${place ? `You’re number ${place} in line` : "You’re in line"}.`; // `house` may be ten seconds behind
  useEffect(() => {
    if (mode !== "waiting") return;
    if (ready) return begin();
    const { instead } = lesson.current, needs = lesson.current.needs();
    if (turn?.state === "over") return needs ? finish(sorry(turn.why)) : record(sorry(turn.why, instead));
    if (needs && busy) return () => { waiting.current = performance.now(); }; // whoever has no use for the recording has nothing better to do than wait. Once they are let in, the clock starts anew.
    const late = () => (needs ? finish(sorry()) : record(busy ? `${full} ${instead} while you wait.` : later(instead)));
    const id = setTimeout(late, Math.max(0, waiting.current + (needs ? LONGER : PATIENCE) * 1000 - performance.now())); // one clock, however many computers are tried
    return () => clearTimeout(id);
  }, [mode, ready, begin, finish, record, turn?.state, turn?.why, busy, full]);
  useEffect(() => {
    if ((mode === "live" || mode === "dropped") && turn?.state === "over") finish((turn.why && GONE[turn.why]) ?? LOST, turn.why === "time");
  }, [mode, turn, finish]);

  // Whoever waits with the recording hears when their computer is there, because its time is running.
  useEffect(() => {
    if (mode !== "recording" || !ready) return;
    setSay(HERE); return () => setSay((s) => (s === HERE ? later(lesson.current.instead) : s)); // it broke, and Convex sends another
  }, [mode, ready]);
  // And when nothing is coming any more. A turn without an id was refused at once, and `record` said why.
  useEffect(() => { if (mode === "recording" && turn?.id && turn.state === "over") setSay(sorry(turn.why, lesson.current.instead)); }, [mode, turn?.id, turn?.state, turn?.why]);

  // Watches the real screen and lets the teacher answer what is on it.
  useEffect(() => {
    if (mode !== "live") return;
    const view = screen.current!, frozen = film.canvas.getContext("2d")!, touch = () => lesson.current.touch(), snap = (spot: Spot) => (touch() ? lesson.current.snap(spot) : undefined);
    let from: Spot | undefined, began: Spot | undefined, shape: Pixels | undefined, held: Spot | undefined; // `held`: where a friend holds the mouse button down
    const starts = (spot: Spot) => { began = spot; shape = live.current?.pixels(); };
    const ends = (spot: Spot, dragged: boolean) => {
      if (!began) return;
      const by: Spot = [spot[0] - began[0], spot[1] - began[1]]; began = undefined; touched.current = performance.now();
      lesson.current.pressed({ at: touched.current, dragged, spot, by, shape }); live.current?.knock();
    };
    const down = (e: PointerEvent) => { if (!touch()) return; from = [e.clientX, e.clientY]; starts(spotIn(view, e)); };
    const up = (e: PointerEvent) => { if (from) ends(spotIn(view, e), Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 30); from = undefined; };
    theirHand.current = ({ x, y, k }) => {
      const spot: Spot = (!held && k === 1 && snap([x, y])) || [x, y]; // a friend's thumb is no smaller
      if (k === 1) { if (!touch()) return; starts(held = spot); }
      const start = held, by = start ? Math.hypot(x - start[0], y - start[1]) : 0, last: Spot = start && by < 30 ? start : spot; // a hand that shakes a little still clicks
      if (k === 2) { if (!start) return; held = undefined; }
      if (touch() || start) live.current?.mouse(last, !!held);
      if (k === 2) ends(last, by > 40);
    };
    // A button is only 26 dots high, and on a phone that is far less than a thumb. What lands just beside it counts as the button. noVNC reports a tap with an event of its own.
    const tap = (e: Event) => {
      const { detail } = e as CustomEvent<{ type: string; clientX: number; clientY: number }>, r = view.getBoundingClientRect(), spot = detail?.type === "onetap" ? snap(spotIn(view, detail)) : undefined;
      if (spot) { detail.clientX = r.left + (spot[0] / 1280) * r.width; detail.clientY = r.top + (spot[1] / 720) * r.height; }
    };
    view.addEventListener("pointerdown", down, true); addEventListener("pointerup", up, true); view.addEventListener("gesturestart", tap, true);
    const id = setInterval(() => {
      const l = live.current, now = l?.pixels();
      if (held && !mateNow.current.friend?.lent) { l?.mouse(held, false); held = began = undefined; } // the friend went, or lost the mouse, while they held its button down
      if (!l || !now) return;
      if (l.dead) return l.hangUp();
      frozen.putImageData(new ImageData(new Uint8ClampedArray(now.data), now.width, now.height), 0, 0); // if the connection drops, this stays, greyed out
      const seconds = ((current.current?.endsAt ?? 0) - Date.now()) / 1000;
      setLeft(seconds);
      if (seconds <= 0) return finish(GONE.time!, true);
      lesson.current.see(l, now, seconds);
    }, 200);
    return () => { clearInterval(id); if (held) live.current?.mouse(held, false); theirHand.current = () => {}; view.removeEventListener("pointerdown", down, true); removeEventListener("pointerup", up, true); view.removeEventListener("gesturestart", tap, true); };
  }, [mode, film, finish]);

  useEffect(() => {
    const leave = () => (modeNow.current === "live" || modeNow.current === "dropped" ? finish(AWAY) : giveBack());
    const back = (e: PageTransitionEvent) => { if (e.persisted && (modeNow.current === "waiting" || modeNow.current === "recording")) go(length - SKIP); }; // the browser kept the page as it was, but its computer is gone
    addEventListener("pagehide", leave); addEventListener("pageshow", back);
    return () => { removeEventListener("pagehide", leave); removeEventListener("pageshow", back); leave(); };
  }, [giveBack, finish]);
  useEffect(() => {
    if (mode !== "film") return;
    const key = (e: KeyboardEvent) => { if (e.code === "Space" && !(e.target as HTMLElement).closest("button")) { e.preventDefault(); setPlaying((p) => !p); } };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [mode]);

  const go = (to: number) => { giveBack(); lesson.current.leave(); mate.forget(); film.rewind(); time.current = to; visit.current = { seconds: 0, bytes: 0 }; setSea(false); setMine([]); setStep(lesson.current.first); setSkipped(false); setPlaying(true); setScene(beats.find((b) => to < b.from + b.seconds)!); setLast(false); setMode("film"); };
  /** On to the last seconds of the film. A computer that is on its way already stays on its way. */
  const skip = () => { time.current = Math.max(time.current, length - SKIP); setSkipped(true); setLast(true); setPlaying(true); };
  /** Asks for a fresh computer in the middle of a visit. */
  const another = () => { giveBack(); setSea(false); current.current = PENDING; ask(); waiting.current = performance.now(); setMode("waiting"); };
  const inside = mode === "live", over = mode === "over";
  const wrap = () => { lesson.current.leave(); finish(over ? ending : inside || mode === "dropped" ? WIPED : WRAP, true); };
  const news = house && mode === "film" ? tally(house) : undefined, none = !more || news?.turns === 0; // the news stands above the picture, on a phone below it
  return {
    film, length, mode, inside, over, playing, setPlaying, scene, skipped, last, step, setStep, stepNow, say, setSay, turn, turnNow: current, turns, ready, left, age, setAge, ending, doing: part.doing,
    screen, hand, bar, liveHost, time, live, touched, visit, modeNow, speaking, clicks, mine, sea, setSea, back, setBack, keys, ringed, slow, answered, setAnswered, dry, more, manual, mate, seen, inLine, busy, place, full, news, none,
    look, point, mark, begin, go, skip, another, wrap, instead: part.instead,
  };
}
