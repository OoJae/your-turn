import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { CANVAS, dim, dropper, FILMED, GREY, HAIR_LINE, LEVELS, likeness, LINE, LOOK, NEAR_OK, NOTES, OK, OK_CORNER, onPhoto, placeAt, RING, SAIL, SAY, sailColour, SKIPPED, UNDO, WHITE, within, type Colour, type Spot } from "../../lessons/old-photo";
import { Credits, type Visit } from "../credits/Credits";
import { colourAt, difference, type Pixels } from "../live/compare";
import { type Clicks, desk, type House, type Manual, type Mark, type Noted, type Turn, usedUp } from "../live/desk";
import { Here, Invite, Mate } from "../friend/Cards";
import type { Hand as FriendsHand } from "../friend/together";
import { useFriend } from "../friend/useFriend";
import { NOBODY } from "../friend/words";
import { Live } from "../live/live";
import { Compare, Keep, Pick, Sending, size } from "../own/Cards";
import { useOwn } from "../own/useOwn";
import { OWN } from "../own/words";
import { recorded, useVoice } from "../voice/voice";
import { Sea } from "../wall/Sea";
import { coach, COVERED, HIDDEN, MISSED, onItsWay, opening, reply, REST, type Snag, stuckAt, type Step, tip } from "./coach";
import { AWAY, blind, GONE, INSTEAD, LOST, phone, price, sorry, tally } from "./excuses";
import { Film } from "./film";
import { picture, signsOf } from "./pictures";
import { RETURNING, Rewind } from "./rewind";
import { boxOpen, type Signs } from "./signs";

type Mode = "film" | "waiting" | "live" | "dropped" | "recording" | "over";
type Beat = { name: string; say: string; from: number; seconds: number; stage: number };
const AHEAD = 14, PATIENCE = 8, SKIP = 8; // seconds: ask for the computer this long before it is needed, wait this long before offering the recording, and show this much of the film to someone who skips it
const LONGER = 25, LATE = 12, REDO = 40; // seconds: the patience of someone with a photo of their own, for whom there is no recording, when that photo is saved without being asked, and how long one more try takes
const CALM = 3000; // ms that the computer gets, on its own side of the line, before the teacher says that a click changed nothing: a busy one may need longer than usual
const UNSURE = 6000, STUCK = 25_000; // ms without a word from the teacher before the page offers help, and before it offers to start again: until then that button would only lure people away from their computer
const BEAT = 12, SOON = 3; // seconds between two signs of life, and while a computer is starting: a line that goes silent then must be noticed in time
const LEADER = 4; // seconds, enough to read what is about to happen
const LATER = `Your computer is taking too long. ${INSTEAD} for now.`, HERE = "Your computer is here, and its time is running. Press the button below.";
/** The visitor's last click or drag. `by`: how far it went. `was`: the sail's colour before it, or when the teacher last spoke about it. `mixed`: it came before the one before it was answered. */
type Press = { at: number; dragged: boolean; spot: Spot; by?: Spot; shape?: Pixels; was?: number[]; mixed: boolean; told?: boolean; slow?: boolean; news?: boolean; marked?: boolean };
const AFTER = new Set<Step>(["undo", "old", "end"]); // the steps after the visitor pressed OK
const PENDING: Turn = { state: "line", tries: 0, pretend: false };
const reading = (say = "") => Math.max(2.4, say.split(" ").length * 0.3 + 1);
const spotIn = (box: Element, e: { clientX: number; clientY: number }): Spot => { const r = box.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1280, ((e.clientY - r.top) / r.height) * 720]; };
const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
const CAPS: Record<string, string> = { ctrl: "Ctrl", shift: "Shift" };

/** Where the box went. It follows the mouse only if it is taken by its top bar, which can't leave the screen at the top. Anything else, and we no longer know: no news. */
function box([x, y]: Spot, { spot, by }: Press): Spot | undefined {
  const bar = { x: LEVELS.x + x - 12, y: LEVELS.y + y - 12, w: LEVELS.w + 24, h: LEVELS.bar + 24 }; // the desktop pulls a window to an edge that is near
  return by && within([spot[0] - by[0], spot[1] - by[1]], bar) ? [x + by[0], Math.max(-LEVELS.y, y + by[1])] : undefined;
}
/** A ring drawn by hand: a little more than once around, and the end misses the beginning. */
type Round = { x: number; y: number; rx: number; ry: number };
const ring = ({ x, y, rx, ry }: Round) => Array.from({ length: 41 }, (_, i) => { const a = -2.2 + (i / 40) * 6.9, k = 1 + 0.07 * (i / 40); return `${i ? "L" : "M"}${(x + Math.cos(a) * rx * k).toFixed(1)} ${(y + Math.sin(a) * ry * k).toFixed(1)}`; }).join("");
/** The hair's line, without its corners. */
const trace = `M${HAIR_LINE[0]}${HAIR_LINE.slice(1, -1).map(([x, y], i) => `Q${x} ${y} ${(x + HAIR_LINE[i + 2][0]) / 2} ${(y + HAIR_LINE[i + 2][1]) / 2}`).join("")}L${HAIR_LINE.at(-1)}`;

/** GIMP's own manual about this step, as Firecrawl found it (convex/firecrawl.ts). */
function Line({ manual, step }: { manual: Manual | null; step?: string }) {
  const it = step && manual?.lines.find((l) => l.step === LINE[step]);
  return it ? <span className="manual"><a href={it.url} target="_blank" rel="noopener">GIMP’s manual</a>: “{it.says}”</span> : null;
}

function plan(film: Film): Beat[] {
  let from = 0;
  const beat = (name: string, seconds: number, stage: number) => { const b = { name, say: SAY[name] ?? "", from, seconds, stage }; from += seconds; return b; };
  return [beat("leader", LEADER, -1), beat("photo", reading(SAY.photo) + 1, -1), ...film.stages.map((s, i) => beat(s.name, Math.max(s.seconds, reading(SAY[s.name])), i))];
}

export function Player() {
  const [film, setFilm] = useState<Film>(), [signs, setSigns] = useState<Signs>(), [failed, setFailed] = useState(false);
  useEffect(() => {
    let here = true;
    const sad = () => here && setFailed(true);
    Film.load("/film/old-photo").then((f) => { if (here) setFilm(f); return f.whole; }).catch(sad);
    signsOf().then(setSigns, sad);
    return () => { here = false; };
  }, []);
  if (failed) return <p className="note">The film didn’t load. Check your connection and reload the page.</p>;
  return film && signs ? <Lesson film={film} signs={signs} /> : <p className="note">Threading the film…</p>;
}

function Lesson({ film, signs }: { film: Film; signs: Signs }) {
  const [beats] = useState(() => plan(film)), length = beats.at(-1)!.from + beats.at(-1)!.seconds;
  const [mode, setMode] = useState<Mode>("film"), [playing, setPlaying] = useState(true), [scene, setScene] = useState(beats[0]), [skipped, setSkipped] = useState(false), [last, setLast] = useState(false); // `last`: only the seconds are left that nobody can skip
  const [step, setStep] = useState<Step>("click"), [say, setSay] = useState(opening(phone)), [turn, setTurn] = useState<Turn>(), [turns, setTurns] = useState(() => (usedUp() ? 0 : undefined)), [ready, setReady] = useState(false), [left, setLeft] = useState(0), [age, setAge] = useState<number>(), [ending, setEnding] = useState("");
  const screen = useRef<HTMLDivElement>(null), hand = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), liveHost = useRef<HTMLDivElement>(null);
  const [house, setHouse] = useState<House | null>(null), [clicks, setClicks] = useState<Clicks | null>(), [mine, setMine] = useState<Mark[]>([]), [sea, setSea] = useState(false);
  const time = useRef(0), live = useRef<Live>(undefined), current = useRef<Turn>(undefined), stepNow = useRef<Step>("click"), modeNow = useRef<Mode>("film");
  const unsent = useRef<Mark[]>([]), touched = useRef(0), waiting = useRef(0), born = useRef(0), closed = useRef<number>(undefined);
  const visit = useRef<Omit<Visit, "news" | "photo" | "spoken" | "manual" | "friend"> & { from?: number }>({ seconds: 0, bytes: 0 }); // for the end credits
  const press = useRef<Press>(undefined); // the click or drag the teacher is about to answer. It outlives a dropped connection, like the ones below.
  const moved = useRef(false), helped = useRef(false), praised = useRef(0), boxAt = useRef<Spot>([0, 0]), [aside, setAside] = useState(0), rewind = useRef<Rewind>(undefined), [back, setBack] = useState(""), [keys, setKeys] = useState(""), [ringed, setRinged] = useState(false), [slow, setSlow] = useState(false), [answered, setAnswered] = useState(false);
  const [dry, setDry] = useState(false); // the last time we asked, today's free computers were used up
  const more = turns !== 0 && !dry && !blind, moreNow = useRef(more); // whether there would be a computer for another go
  const paused = useRef(false); paused.current = !playing;
  const speaking = useRef<{ on: boolean; busy(): boolean }>({ on: false, busy: () => false }); // the teacher's voice: whether it is switched on, and in the middle of a sentence
  const [manual, setManual] = useState<Manual | null>(null), [asked, setAsked] = useState<{ at: Snag; under: string; ring?: Round } & Partial<Noted>>(); // `asked`: they pressed "I'm stuck", while the teacher's words were those in `under`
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

  /** On a phone, brings a place on the computer's screen into sight. It only moves if that place is near the edge or out of sight. `low`: down to the lower edge, so that a thumb has room below OK. */
  const shown = useRef(LOOK.click), sight = useRef(1280); // the left edge of what is in sight, and how much of the screen's 1280 dots that is
  useEffect(() => {
    const s = screen.current!, gate = s.parentElement!, watcher = new ResizeObserver(() => { sight.current = Math.min(1280, (1280 * gate.clientWidth) / s.clientWidth); });
    watcher.observe(gate); watcher.observe(s);
    return () => watcher.disconnect();
  }, []);
  const look = useCallback((x: number, exactly = false, low = false) => {
    screen.current?.style.setProperty("--low", low ? "1" : "0");
    if (!exactly && x > shown.current + 90 && x < shown.current + sight.current - 90) return;
    shown.current = Math.max(0, Math.min(1280 - sight.current, exactly ? x : x - sight.current / 2)); screen.current?.style.setProperty("--look", String(shown.current));
  }, []);
  /** Shows the teacher's hand where it is in this stage. */
  const point = useCallback((stage: string, h?: { x: number; y: number; down: boolean }) => {
    if (stage in LOOK) look(LOOK[stage], true); else if (h) look(h.x);
    const at = hand.current; if (!at) return;
    at.style.opacity = h ? "1" : "0";
    if (h) { at.style.left = `${h.x / 12.8}%`; at.style.top = `${h.y / 7.2}%`; at.dataset.down = String(h.down); }
  }, [look]);

  // The visitor's own photo. It goes through the same computer, or a fresh one.
  const own = useOwn({
    phone, around: film.last && colourAt(film.last, GREY, 2),
    address: () => current.current?.address, screen: () => live.current?.pixels(), settled: (moment) => !!live.current?.settled(moment), shows: (moment) => !!live.current?.shows(moment), late: () => live.current?.late ?? 0,
    open: () => { const now = live.current?.pixels(); return !now || boxOpen(now, signs); },
    follow: (stage, h) => { if (stage === "open Levels") boxAt.current = [0, 0]; point(stage, h && { x: h[0], y: h[1], down: !!h[2] }); },
    another: () => { giveBack(); setSea(false); current.current = PENDING; ask(); waiting.current = performance.now(); setMode("waiting"); },
    saved: () => { unsent.current.push({ x: 0, y: 0, colour: "photo" }); beat(); },
    voice: () => speaking.current,
  });
  const { now: ownNow, send, save, watch, reopen, over: ownOver, leave: ownLeave } = own;
  // A friend who came through a link. If they may click, their hand goes the way of the visitor's own mouse, and the teacher answers it.
  const theirHand = useRef<(h: FriendsHand) => void>(() => {});
  const mate = useFriend({ turn: turn?.id, on: mode === "live" || mode === "dropped", phone, did: (h) => theirHand.current(h), points: ({ x }) => { touched.current = performance.now(); look(x); } });
  const mateNow = useRef(mate); mateNow.current = mate;

  /** Tells Convex the visitor is still here, and what they clicked. */
  const beat = useCallback(() => {
    const t = current.current, { at } = ownNow.current, inside = modeNow.current === "live";
    if (!t || t.state === "over" || (modeNow.current === "film" && (paused.current || document.hidden))) return; // nobody is watching, so the computer may go to somebody else
    const busy = at === "sending" || at === "teaching" || at === "saving", since = performance.now() - touched.current;
    desk.still(!inside ? modeNow.current : at ? `own ${at}` : stepNow.current, inside && (busy || mateNow.current.waits() || since < (at === "pick" ? 90_000 : 30_000)), unsent.current.splice(0));
  }, [ownNow]);
  useEffect(() => { if (mode === "live") beat(); }, [mode, beat]); // Convex counts the turn from here on
  const together = !!mate.friend; useEffect(() => { if (together) beat(); }, [together, step, mode, own.at, beat]); // the friend's page says what the visitor has to do
  const starting = turn?.state === "asked" || turn?.state === "starting";
  useEffect(() => { const id = setInterval(beat, (starting ? SOON : BEAT) * 1000); return () => clearInterval(id); }, [beat, starting]);
  // A page asks only for the news that it shows, and for none in the background: Convex's free plan counts every update.
  const [seen, setSeen] = useState(!document.hidden);
  useEffect(() => { const look = () => setSeen(!document.hidden); document.addEventListener("visibilitychange", look); return () => document.removeEventListener("visibilitychange", look); }, []);
  const inLine = !!turn?.id && turn.state === "line", showsHouse = seen && (mode === "film" || inLine), showsSea = seen && (mine.length > 0 || mode === "over" || own.at === "pick");
  useEffect(() => (showsHouse ? desk.house(setHouse) : undefined), [showsHouse]);
  useEffect(() => (showsSea ? desk.sea(setClicks) : undefined), [showsSea]);

  useEffect(() => {
    if ((mode !== "live" && mode !== "recording") || (own.at && own.at !== "yours")) return; // elsewhere it follows the teacher's hand
    const theBox = !own.at && (step === "ok" || step === "drag"); // wherever the visitor has dragged it
    look(own.at ? LOOK.click : theBox ? LOOK.ok + aside : LOOK[step] ?? LOOK.click, true, theBox && step === "ok");
  }, [mode, step, aside, own.at, look]);

  /** Draws one moment of the film. False if it hasn't arrived that far. */
  const draw = useCallback((when: number) => {
    const t = Math.min(when, length - 0.001), b = beats.find((x) => t < x.from + x.seconds)!;
    if (b.stage >= 0 ? !film.show(b.stage, t - b.from) : !film.show(0, 0) && b.name !== "leader") return false;
    setScene(b); setLast(t >= length - SKIP);
    if (bar.current) bar.current.style.transform = `scaleX(${t / length})`;
    setKeys((b.stage >= 0 && film.keys(b.stage, t - b.from)) || "");
    setRinged(b.name === RING.stage && t - b.from > RING.from && t - b.from < RING.to);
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

  /** The visit is over. What is left on the picture: everyone's clicks, or the credits after a visit that went well. */
  const finish = useCallback((words: string, well = false) => {
    const v = visit.current; if (v.from) { v.seconds = (Date.now() - v.from) / 1000; v.from = undefined; }
    setEnding(words); setSea(!well); setMode("over"); ownOver(moreNow.current ? OWN.anew(words === GONE.time ? "Time’s up." : "That computer is gone.") : undefined); giveBack();
  }, [giveBack, ownOver]);
  const dropped = useCallback(async () => {
    const t = current.current, l = live.current;
    if (!t?.address || !l) return;
    if (t.endsAt! - Date.now() < 3000) return finish(GONE.time!, true);
    const r = rewind.current; r?.hold(false); setBack(r && !r.idle ? RETURNING : press.current?.slow ? onItsWay(phone) : ""); setMode("dropped"); // the button goes, and nobody would hear that it was let go
    if (await l.rejoin(t.address)) setMode((m) => (m === "dropped" ? "live" : m));
    else if (live.current === l) finish(LOST);
  }, [finish, phone]);
  const begin = useCallback(() => {
    const t = current.current!, now = Date.now(), photo = ownNow.current.at === "sending"; // it has been waiting for this computer
    press.current = undefined; closed.current = undefined; moved.current = helped.current = false; boxAt.current = [0, 0]; setAside(0); rewind.current = new Rewind((key) => live.current?.control(key), signs, (moment) => !!live.current?.settled(moment), () => speaking.current.busy());
    visit.current = { ...visit.current, number: t.number, took: t.took, pretend: t.pretend, from: now };
    live.current?.handOver(); live.current!.onend = () => void dropped();
    if (t.left !== undefined) setTurns(t.left);
    setBack(""); setStep(photo ? "end" : "click"); setSay(photo ? OWN.still : opening(phone)); setLeft((t.endsAt! - now) / 1000); setAge(photo ? undefined : Math.round((now - born.current) / 1000)); setMode("live");
    if (!live.current!.up) void dropped(); // it broke in this very moment
    if (photo) void send();
  }, [dropped, signs, send, ownNow]);
  useEffect(() => { if (mode !== "live" || age === undefined) return; const id = setTimeout(() => setAge(undefined), 12_000); return () => clearTimeout(id); }, [mode, age]);
  const record = useCallback((words: string) => { setStep("click"); setSay(words); setAnswered(false); setMode("recording"); }, []);
  // Everyone passes through the line, most of them in a moment, on a slow connection in two or three seconds. Only someone still in it after that hears about it.
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!inLine) return setBusy(false); const id = setTimeout(() => setBusy(true), 4000); return () => clearTimeout(id); }, [inLine]);
  const place = inLine && busy && house ? house.line.indexOf(turn!.id!) + 1 : 0, full = `Every computer is busy. ${place ? `You’re number ${place} in line` : "You’re in line"}.`; // `house` may be ten seconds behind
  useEffect(() => {
    if (mode !== "waiting") return;
    if (ready) return begin();
    const photo = !!ownNow.current.at;
    if (turn?.state === "over") return photo ? finish(sorry(turn.why, true)) : record(sorry(turn.why));
    if (photo && busy) return () => { waiting.current = performance.now(); }; // whoever brings a photo has nothing better to do than wait. Once they are let in, the clock starts anew.
    const late = () => (photo ? finish(sorry(undefined, true)) : record(busy ? `${full} ${INSTEAD} while you wait.` : LATER));
    const id = setTimeout(late, Math.max(0, waiting.current + (photo ? LONGER : PATIENCE) * 1000 - performance.now())); // one clock, however many computers are tried
    return () => clearTimeout(id);
  }, [mode, ready, begin, finish, record, turn?.state, turn?.why, busy, full, ownNow]);
  useEffect(() => {
    if ((mode === "live" || mode === "dropped") && turn?.state === "over") finish((turn.why && GONE[turn.why]) ?? LOST, turn.why === "time");
  }, [mode, turn, finish]);

  // Whoever waits with the recording hears when their computer is there, because its time is running.
  useEffect(() => {
    if (mode !== "recording" || !ready) return;
    setSay(HERE); return () => setSay((s) => (s === HERE ? LATER : s)); // it broke, and Convex sends another
  }, [mode, ready]);
  // And when nothing is coming any more. A turn without an id was refused at once, and `record` said why.
  useEffect(() => { if (mode === "recording" && turn?.id && turn.state === "over") setSay(sorry(turn.why)); }, [mode, turn?.id, turn?.state, turn?.why]);

  // Watches the real screen and lets the teacher answer what is on it.
  useEffect(() => {
    if (mode !== "live") return;
    const view = screen.current!, frozen = film.canvas.getContext("2d")!, theirs = () => !ownNow.current.at || ownNow.current.at === "yours";
    let from: Spot | undefined, began: Spot | undefined, shape: Pixels | undefined, drag: number | undefined, held: Spot | undefined; // `drag`: when they last moved the box. `held`: where a friend holds the mouse button down
    const starts = (spot: Spot) => { began = spot; shape = live.current?.pixels(); };
    const ends = (spot: Spot, dragged: boolean) => {
      if (!began) return;
      const before = press.current, mixed = !!before && !before.told, by: Spot = [spot[0] - began[0], spot[1] - began[1]];
      began = undefined; touched.current = performance.now();
      press.current = { at: touched.current, dragged, spot, by, shape, was: mixed ? before.was : shape && colourAt(shape, SAIL), mixed, slow: mixed && before.slow && (live.current?.late ?? 0) > 1500 };
      live.current?.knock();
    };
    const down = (e: PointerEvent) => { if (!theirs()) return; from = [e.clientX, e.clientY]; starts(spotIn(view, e)); };
    const up = (e: PointerEvent) => { if (from) ends(spotIn(view, e), Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 30); from = undefined; };
    theirHand.current = ({ x, y, k }) => {
      const near = !held && k === 1 && !ownNow.current.at && stepNow.current === "ok" && !moved.current && within([x, y], NEAR_OK), spot: Spot = near ? [OK[0], OK[1]] : [x, y]; // a friend's thumb is no smaller
      if (k === 1) { if (!theirs()) return; starts(held = spot); }
      const start = held, by = start ? Math.hypot(x - start[0], y - start[1]) : 0, last: Spot = start && by < 30 ? start : spot; // a hand that shakes a little still clicks
      if (k === 2) { if (!start) return; held = undefined; }
      if (theirs() || start) live.current?.mouse(last, !!held);
      if (k === 2) ends(last, by > 40);
    };
    // OK is only 26 dots high, and on a phone that is far less than a thumb. What lands just beside it counts as OK. noVNC reports a tap with an event of its own.
    const tap = (e: Event) => {
      const { detail } = e as CustomEvent<{ type: string; clientX: number; clientY: number }>, r = view.getBoundingClientRect();
      if (detail?.type !== "onetap" || ownNow.current.at || stepNow.current !== "ok" || moved.current || closed.current || !within(spotIn(view, detail), NEAR_OK)) return;
      detail.clientX = r.left + (OK[0] / 1280) * r.width; detail.clientY = r.top + (OK[1] / 720) * r.height;
    };
    view.addEventListener("pointerdown", down, true); addEventListener("pointerup", up, true); view.addEventListener("gesturestart", tap, true);
    const id = setInterval(() => {
      const l = live.current, now = l?.pixels(), theirPhoto = ownNow.current;
      if (held && !mateNow.current.friend?.lent) { l?.mouse(held, false); held = began = undefined; } // the friend went, or lost the mouse, while they held its button down
      if (!l || !now) return;
      if (l.dead) return l.hangUp();
      frozen.putImageData(new ImageData(new Uint8ClampedArray(now.data), now.width, now.height), 0, 0); // if the connection drops, this stays, greyed out
      const seconds = ((current.current?.endsAt ?? 0) - Date.now()) / 1000;
      setLeft(seconds);
      if (seconds <= 0) return finish(GONE.time!, true);
      if (theirPhoto.at) {
        const p = press.current, there = p?.dragged && box(boxAt.current, p); if (there) { boxAt.current = there; press.current = undefined; } // they moved the box, and that is no answer to the teacher
        setBack(watch(press.current) ? onItsWay(phone) : "");
        if ((theirPhoto.at === "yours" || theirPhoto.at === "pick") && theirPhoto.changed && theirPhoto.saved?.of !== theirPhoto.photo && seconds < LATE) save(true);
        return;
      }
      const p = press.current, wait = p ? performance.now() - p.at : 0, sail = colourAt(now, SAIL), colour = sailColour(sail), open = boxOpen(now, signs), back = rewind.current!;
      closed.current = open ? undefined : closed.current ?? performance.now();
      const gone = !open && l.settled(closed.current! - (p && within(p.spot, NEAR_OK) ? 900 : 0)); // without OK the box goes first, and only then does GIMP draw the photo without its colours. A busy computer needs a while for that.
      const dragged = !!p?.dragged && !!p.shape && wait > 250 && difference(now, p.shape, CANVAS) > 0.02;
      // A new colour is an answer, however late it comes. If the photo stays pink, that is only worth a word once the computer had its time.
      const on = p && onPhoto(p.spot), place = on && placeAt(on), changed = !!p?.was && wait > 150 && wait < 30_000 && p.was.some((v, i) => Math.abs(v - sail[i]) > 3), settled = !p || (l.settled(p.at) && (changed || colour !== "pink" || l.shows(p.at + CALM)));
      const clicked = !!p && !dragged && (!p.dragged || !!on) && (changed || (!p.told && settled && colour === "pink")), missed = !!p && !p.told && settled && open && stepNow.current === "ok" && !moved.current && within(p.spot, OK_CORNER);
      if (p) {
        if (clicked) { p.was = sail; p.news ||= changed; }
        if (clicked || settled) { p.told = true; p.slow = false; } else if (on && !p.dragged && !p.told && Math.min(wait, l.late) > 1500) p.slow = true;
        // A dot for everyone's sea, as soon as it is certain that this click made this colour, and not the one just before it.
        if (p.news && !p.marked && on && colour && open && (settled || !p.mixed) && !AFTER.has(stepNow.current)) {
          const mark = { x: on[0], y: on[1], colour }; p.marked = true;
          unsent.current.push(mark); setMine((all) => [...all, mark]); beat();
        }
      }
      if (AFTER.has(stepNow.current)) { back.look(now, colour === "pink"); setBack(back.say); } else setBack(p?.slow ? onItsWay(phone) : "");
      if (dragged && open) { boxAt.current = box(boxAt.current, p) ?? [0, 0]; setAside(boxAt.current[0]); }
      // Right after a drag the box may still be on its way across the photo, so the teacher looks again once it has arrived.
      if (clicked) drag = undefined; else if (dragged) drag = p.at;
      const arrived = drag !== undefined && !dragged && l.settled(drag); if (arrived) drag = undefined;
      const okay: Spot = [OK[0] + boxAt.current[0], OK[1] + boxAt.current[1]], hidden = !within(okay, { x: 10, y: 0, w: 1260, h: 715 });
      const next = open || gone ? coach(stepNow.current, { colour, boxOpen: open, reset: clicked && open && colour === "pink" && dim(sail), clicked, place, rested: performance.now() - praised.current > REST && !speaking.current.busy(), dragged: dragged || (arrived && stepNow.current === "click"), moved: moved.current || helped.current, hidden, undone: back.undone, cancelled: gone && back.idle && colour === "pink" && dim(sail) && performance.now() - closed.current! < 6000 }, phone) : undefined;
      moved.current ||= dragged;
      if (dragged) press.current = undefined;
      if (next) { if (next.step === "see") praised.current = performance.now(); setStep(next.step); setSay(next.say); setAge(undefined); setAsked(undefined); } else if (missed && !clicked) setSay(MISSED);
      // Nobody loses their turn over a closed box. If the teacher can't open it again, what the coach said stands.
      if (next?.step === "lost") void reopen(open ? OWN.reset : OWN.closed, WHITE, open || dim(sail) ? [] : UNDO).then((ok) => {
        if (!ok) return;
        press.current = closed.current = drag = undefined; moved.current = false; boxAt.current = [0, 0]; setAside(0); setStep("click"); setSay(opening(phone));
      });
    }, 200);
    return () => { clearInterval(id); if (held) live.current?.mouse(held, false); theirHand.current = () => {}; view.removeEventListener("pointerdown", down, true); removeEventListener("pointerup", up, true); view.removeEventListener("gesturestart", tap, true); };
  }, [mode, signs, film, finish, beat, watch, save, reopen, ownNow]);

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

  const go = (to: number) => { giveBack(); ownLeave(); mate.forget(); film.rewind(); time.current = to; visit.current = { seconds: 0, bytes: 0 }; setSea(false); setMine([]); setStep("click"); setSkipped(false); setPlaying(true); setScene(beats.find((b) => to < b.from + b.seconds)!); setLast(false); setMode("film"); };
  /** On to the last seconds of the film. A computer that is on its way already stays on its way. */
  const skip = () => { time.current = Math.max(time.current, length - SKIP); setSkipped(true); setLast(true); setPlaying(true); };
  /** In the recording a click shows what the real program did when we clicked a dot like that one. */
  const inRecording = async (spot: Spot) => {
    const on = onPhoto(spot);
    if (!on) return setSay("The recording only answers clicks on the photo.");
    const place = placeAt(on), red = Math.hypot(spot[0] - FILMED.jacket[0], spot[1] - FILMED.jacket[1]) < 24;
    const colour: Colour = !blind && film.last ? dropper(colourAt(film.last, [Math.round(spot[0]), Math.round(spot[1])], 2)) : red ? "green" : place === "sea" ? "other" : "white";
    const was = await picture(`after-${likeness(colour, place)}`).catch(() => undefined);
    if (modeNow.current !== "recording") return;
    setAsked(undefined);
    if (!was) return setSay(`That answer didn’t load. Check your connection and ${phone ? "tap" : "click"} again.`);
    film.canvas.getContext("2d")!.drawImage(was.image, 0, 0); setAnswered(true);
    setSay(`${reply(colour, place)}${colour === "white" ? " The real program did this when we filmed it." : ""}`);
  };
  /** For visitors without a mouse or a finger: the page clicks for them. */
  const help = () => {
    if (mode === "recording") return void inRecording(SAIL);
    const l = live.current, shape = l?.pixels(), spot = step === "ok" ? OK : SAIL; if (!l || !shape) return;
    helped.current = true; touched.current = performance.now();
    press.current = { at: touched.current, dragged: false, spot, shape, was: colourAt(shape, SAIL), mixed: false };
    l.click(spot); l.knock();
  };

  const hold = (on: boolean) => { if (on) touched.current = performance.now(); rewind.current?.hold(on); };
  const news = house && mode === "film" ? tally(house) : undefined, none = !more || news?.turns === 0; // the news stands above the picture, on a phone below it
  const inside = mode === "live", over = mode === "over", waits = !!own.photo && own.saved?.of !== own.photo; // `waits`: a photo that hasn't been brought back yet
  const [unsure, setUnsure] = useState(false), [stuck, setStuck] = useState(false);
  useEffect(() => { setUnsure(false); setStuck(false); const some = setTimeout(() => setUnsure(true), UNSURE), long = setTimeout(() => setStuck(true), STUCK); return () => { clearTimeout(some); clearTimeout(long); }; }, [mode, step, say, own.at, own.say]);
  const again = over || (mode === "recording" && (turn?.state === "over" || (stuck && !inLine))) || (inside && !AFTER.has(step) && (step === "lost" || stuck));
  const usual = mode === "film" ? (slow ? "Threading the film…" : skipped ? SKIPPED(phone) : scene.name === "leader" && none ? SAY["leader, no computer"] : scene.say)
    : mode === "dropped" && own.at !== "saved" ? "The connection dropped. Going back to your computer."
    : mode === "waiting" && busy ? full
    : inside && back ? back
    : own.at === "pick" || own.at === "sending" || (own.at && !over) ? own.say
    : mode === "waiting" ? "Hold on. Your computer is on its way." : over ? ending : say;
  const snag: Snag | undefined = own.at ? (own.at === "yours" && !own.tried && inside ? "own" : undefined) : mode === "recording" ? (answered || ready ? undefined : "click") : inside && !back ? (step === "click" && say === COVERED ? "drag" : stuckAt(step)) : undefined;
  const hint = asked && asked.at === snag && asked.under === usual ? asked : undefined, words = hint ? tip(hint.at, phone) : usual;
  /** The teacher says it once more in other words, with a ring around the place, and Convex notes that this step isn't clear enough. */
  const unstick = () => {
    const at = snag!, [x, y] = boxAt.current; touched.current = performance.now();
    setAsked({ at, under: usual, ring: at === "click" ? { x: SAIL[0], y: SAIL[1], rx: 74, ry: 62 } : at === "drag" ? { x: LEVELS.x + x + LEVELS.w / 2, y: LEVELS.y + y + LEVELS.bar / 2, rx: 210, ry: 27 } : at === "ok" ? { x: OK[0] + x, y: OK[1] + y, rx: 46, ry: 27 } : undefined });
    void desk.stuck(at, phone, mode === "recording").then((n) => { if (!n) return; if (n.noted) visit.current.noted = true; setAsked((a) => (a?.at === at ? { ...a, ...n } : a)); });
  };
  const voice = useVoice(words, (mode === "film" && !playing) || !seen); speaking.current = voice;
  const read = hint?.at ?? (mode === "film" && !playing && !slow ? scene.name : undefined), line = read && manual?.lines.some((l) => l.step === LINE[read]) ? <Line manual={manual} step={read} /> : undefined; // whoever pauses or is stuck has the time for it
  const note = line ?? (hint ? undefined : mode === "film" && !slow ? NOTES[scene.name] : mode === "live" && !own.at && age !== undefined && !turn?.pretend ? `Started ${age} seconds ago by Daytona. Handed to you by Convex.` : undefined);
  const count = scene.name === "leader" ? Math.min(LEADER, Math.max(1, LEADER - Math.floor(time.current - scene.from))) : 0, seaShown = sea && mode !== "film" && !own.at;
  const helper = mode === "recording" || (mode === "live" && !own.at && step === "click") ? `${phone ? "Tap" : "Click"} the sail for me` : mode === "live" && !own.at && step === "ok" && !moved.current ? "Press OK for me" : "";
  const invites = inside && mate.can && !mate.friend && !own.at && !sea && !back && (unsure || !!hint || step === "end"), lends = inside && !!mate.friend && !sea && (!own.at || own.at === "yours"), callIt = mate.name === NOBODY ? "your friend" : mate.name;
  const wrap = () => { ownLeave(); finish(over ? ending : `That’s a wrap.${inside || mode === "dropped" ? " Your computer has been wiped." : ""}`, true); };
  return (
    <main className={`player ${mode}${own.at === "teaching" ? " teaching" : ""}${recorded ? " voiced" : ""}`}>
      <header>
        <h1>Your Turn</h1>
        <p className="lesson">Bring back an old photo</p>
        <p className="line">{mode === "live" && turn
          ? <><b>{turn.pretend ? "Pretend" : "Real"} computer <span className="long">{turn.number}</span></b> <span className={left < 20 ? "soon" : ""}><span className="long">yours for </span>{clock(left)}</span></>
          : mode === "recording" ? <b>Recording{busy ? `. ${place ? `Number ${place} in line` : "You’re in line"}` : ""}</b> : <span className="long">{turns === 0 && (!turn || turn.state === "over") ? "You’ve had your turns for today." : news?.left}</span>}</p>
        {recorded && <button className={`sound ${voice.on ? "" : "quiet"}`} onClick={voice.toggle} aria-label={voice.on ? "AI voice on. Switch it off" : "Sound: hear the teacher, an AI voice"}><Speaker on={voice.on} />{voice.on ? <span>AI<span className="long"> voice</span></span> : <span className="long">Sound</span>}</button>}
      </header>
      <div className="stand"><div className="gate">
        <div className="screen" ref={screen} onClick={mode === "recording" ? (e) => void inRecording(spotIn(film.canvas, e)) : undefined}>
          <div className="live" ref={liveHost} inert={mode !== "live" || (!!own.at && own.at !== "yours")} />
          {mode === "film" && ringed && <svg className="ring" viewBox="0 0 1280 720" aria-hidden="true"><path pathLength="1" d={ring(RING)} /><path className="trace" pathLength="1" d={trace} /></svg>}
          {hint?.ring && <svg className="ring" viewBox="0 0 1280 720" aria-hidden="true"><path pathLength="1" d={ring(hint.ring)} /></svg>}
          <div className="hand" ref={hand} aria-hidden="true"><Hand /></div>
          {mate.friend && <>{mate.spot && <Here key={mate.spot.n} spot={mate.spot} />}<Mate hand={mate.hand} name={mate.name} /></>}
        </div>
        {scene.name === "photo" && mode === "film" && <img className="card photo" src="/film/photo.jpg" alt="A sailing boat in 1973. The whole photo has faded to pink." />}
        {scene.name === "leader" && mode === "film" && <div className="card leader" aria-hidden="true"><img src="/film/photo.jpg" alt="" hidden /><i /><b key={count}>{count}</b></div>}
        {mode === "film" && keys && <div className="keys" aria-hidden="true">{keys.split("+").map((k) => <kbd key={k}>{CAPS[k] ?? k.toUpperCase()}</kbd>)}</div>}
        {note && <p className="aside">{note}</p>}
        {(inside || mode === "dropped") && mate.link && <p className={`with${mate.friend ? "" : " waits"}`} aria-live="polite">{!mate.friend ? "Waiting for your friend" : mate.says ? `${mate.name}: “${mate.says}”` : mate.friend.lent ? `${mate.name} has the mouse` : `${mate.name} is here`}</p>}
        {inside && mate.card && mate.link && <Invite link={mate.link} phone={phone} copied={mate.copied} />}
        {seaShown && <Sea clicks={clicks} mine={mine} />}
        {over && !sea && !own.at && <Credits visit={{ ...visit.current, news: desk.news, photo: !!own.saved, spoken: voice.spoken(), manual: manual?.readAt, friend: mate.met() }} clicks={clicks ? clicks.totals.pink + clicks.totals.white + clicks.totals.green + clicks.totals.other : 0} />}
        {own.at === "pick" && <Pick take={own.take} open={() => { touched.current = performance.now(); }} count={clicks?.totals.photo ?? 0} />}
        {own.at === "sending" && <Sending photo={own.reading ? undefined : own.photo} />}
        {own.at === "saved" && own.saved && <Compare saved={own.saved} />}
      </div></div>
      <div className="say" aria-live="polite"><p key={words}>{voice.at === undefined ? words : words.split(" ").map((w, i) => <span key={i} className={i > voice.at! ? "later" : undefined}>{w} </span>)}{own.at === "saved" && own.saved && !own.making && <small>{size(own.saved)}</small>}</p>{line}</div>
      <nav>{inside && mate.card ? <><button onClick={mate.copy}>Copy the link</button><button className="quiet" onClick={mate.close}>Back to my computer</button></> : <>{hint?.before !== undefined && !(phone && lends) && <p className="noted">{hint.before ? `Noted. ${hint.before} other${hint.before === 1 ? " was" : "s were"} stuck here too.` : "Noted, so that we can make it clearer."}</p>}{own.at && own.at !== "saved" && !over && !inside ? <button className="quiet" onClick={wrap}>Never mind</button>
        : own.at ? <>
          {own.at === "pick" && <button className="quiet" onClick={own.back}>Back</button>}
          {own.at === "yours" && own.tried && <button className={own.changed ? "" : "quiet"} onClick={() => own.save()}>Save my photo</button>}
          {own.at === "yours" && own.kept && left > REDO && <button className="quiet" onClick={() => void own.redo()}>Try another spot</button>}
          {(own.at === "saved" || own.at === "pick") && own.saved && <Keep saved={own.saved} making={own.making} phone={phone} quiet={own.at === "pick" ? "quiet" : ""} />}
          {own.photo && own.at !== "pick" && own.at !== "saving" && (!over || more) && <button className="quiet" onClick={own.pick}>Another photo</button>}
          {(own.at === "yours" || own.at === "saved") && <button className="quiet" onClick={wrap}>Finish</button>}
          {own.at === "yours" && snag && unsure && !hint && <button className="quiet" onClick={unstick}>I’m stuck</button>}
        </> : <>
          {mode === "film" && <><button onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>
            {!last && <button className="quiet" onClick={skip}>Skip to my turn</button>}</>}
          {inside && !sea && (step === "undo" || step === "old") && <button className="hold" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); }} onLostPointerCapture={() => hold(false)} onContextMenu={(e) => e.preventDefault()} // a slipping thumb keeps its hold, and a long press opens no menu
            onKeyDown={(e) => { if (e.code === "Space" && !e.repeat) hold(true); }} onKeyUp={(e) => { if (e.code === "Space") hold(false); }}>Hold to undo everything</button>}
          {mode === "recording" && ready && <button onClick={begin}>Your computer is ready. Use it</button>}
          {snag && unsure && !hint && <button className="quiet" onClick={unstick}>I’m stuck</button>}
          {helper && <button className={`quiet${hint ? "" : " helper"}`} onClick={help}>{helper}</button>}
          {invites && <button className="quiet" onClick={mate.ask}>{mate.link ? (phone ? "Ask again" : "Show the link again") : step === "end" ? "Invite a friend" : "Ask a friend"}</button>}
          {inside && mate.shut && <p className="noted">{mate.shut}</p>}
          {inside && step === "end" && !sea && <button onClick={own.pick}>Do this to your own photo</button>}
          {over && own.saved && <Keep saved={own.saved} making={own.making} phone={phone} />}
          {over && more && <button className={own.saved ? "quiet" : ""} onClick={waits ? own.next : own.pick}>{waits ? "Go on with your photo" : own.saved ? "Another photo" : "Bring back your own photo"}</button>}
          {((inside && mine.length > 0 && (step === "end" || sea)) || over) && <button className="quiet" onClick={() => setSea(!sea)}>{!sea ? "See everyone’s clicks" : inside ? "Back to your computer" : "See the credits"}</button>}
          {((inside && AFTER.has(step)) || (mode === "recording" && answered)) && <button className="quiet" onClick={wrap}>Finish</button>}
          {again && <button className={step === "lost" && inside ? "" : "quiet"} onClick={() => go(length - SKIP)}>{over ? "Go again" : "Start again"}{price(dry ? 0 : turns, inside)}</button>}
        </>}
        {lends && <button className={mate.friend!.lent ? "" : "quiet"} onClick={() => { touched.current = performance.now(); mate.lend(!mate.friend!.lent); }}>{mate.friend!.lent ? "Take the mouse back" : `Let ${callIt} click`}</button>}</>}
      </nav>
      {(mode === "film" || over) && <p className="tally"><span>{news && `${news.people} ${turns === 0 ? "" : news.left}`}</span> <a href="/about.html" target="_blank">About this page</a></p>}
      <div className="reel" aria-hidden="true"><div ref={bar} style={{ transform: "scaleX(0)" } as CSSProperties} /></div>
    </main>
  );
}

const Speaker = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9z" /><path className="waves" d={on ? "M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" : "M16 9.5l5 5M21 9.5l-5 5"} /></svg>;
const Hand = () => (
  <svg viewBox="0 0 64 84"><path d="M22 6c4 0 7 3 7 7v23l3-1c3-1 6 0 7 3 3-2 7-1 8 2 4-1 8 1 8 6v14c0 9-6 15-15 15H29c-5 0-9-2-12-6L5 52c-2-3-1-7 2-8 3-2 6-1 8 1l1 1V13c0-4 2-7 6-7z" /><path className="cuff" d="M20 74h32v9H20z" /></svg>
);
