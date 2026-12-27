// The photo lesson: one click in GIMP takes the pink out of a photo from 1973, and then out of the visitor's own.
import { useEffect, useRef, useState } from "react";
import { CANVAS, dim, dropper, FILMED, GREY, HAIR_LINE, LEVELS, likeness, LINE, LOOK, NEAR_OK, NOTES, OK, OK_CORNER, onPhoto, placeAt, RING, SAIL, SAY, sailColour, SKIPPED, UNDO, WHITE, within, type Colour, type Spot } from "../../lessons/old-photo";
import { after } from "../../lessons/shelf";
import { Credits } from "../credits/Credits";
import { colourAt, difference, type Pixels } from "../live/compare";
import type { Snag } from "../live/desk";
import type { Live } from "../live/live";
import { blind, phone } from "../player/excuses";
import type { Film } from "../player/film";
import { Again, Frame, Friend, Ready, Ring, Stuck, Wall, Watching } from "../player/Frame";
import { picture } from "../player/pictures";
import { plan, type Press as Plain, type Show, useShow } from "../player/useShow";
import { useTalk } from "../player/useTalk";
import { onItsWay } from "../player/words";
import { coach, COVERED, HIDDEN, INSTEAD, MISSED, opening, reply, REST, stuckAt, type Step, tip } from "./coach";
import { Compare, Keep, Pick, Sending, size } from "./own/Cards";
import { useOwn } from "./own/useOwn";
import { OWN } from "./own/words";
import { RETURNING, Rewind } from "./rewind";
import { Sea } from "./Sea";
import { boxOpen, type Signs } from "./signs";

const LATE = 12, REDO = 40; // seconds: when a photo of their own is saved without being asked, and how long one more try takes
const CALM = 3000; // ms that the computer gets, on its own side of the line, before the teacher says that a click changed nothing: a busy one may need longer than usual
/** The visitor's last click or drag. `was`: the sail's colour before it, or when the teacher last spoke about it. `mixed`: it came before the one before it was answered. */
type Press = Plain & { was?: number[]; mixed: boolean; told?: boolean; slow?: boolean; news?: boolean; marked?: boolean };
const AFTER = new Set<Step>(["undo", "old", "end"]); // the steps after the visitor pressed OK

/** Where the box went. It follows the mouse only if it is taken by its top bar, which can't leave the screen at the top. Anything else, and we no longer know: no news. */
function box([x, y]: Spot, { spot, by }: Press): Spot | undefined {
  const bar = { x: LEVELS.x + x - 12, y: LEVELS.y + y - 12, w: LEVELS.w + 24, h: LEVELS.bar + 24 }; // the desktop pulls a window to an edge that is near
  return by && within([spot[0] - by[0], spot[1] - by[1]], bar) ? [x + by[0], Math.max(-LEVELS.y, y + by[1])] : undefined;
}
/** The hair's line, without its corners. */
const trace = `M${HAIR_LINE[0]}${HAIR_LINE.slice(1, -1).map(([x, y], i) => `Q${x} ${y} ${(x + HAIR_LINE[i + 2][0]) / 2} ${(y + HAIR_LINE[i + 2][1]) / 2}`).join("")}L${HAIR_LINE.at(-1)}`;

export function Photo({ film, signs }: { film: Film; signs: Signs }) {
  const [beats] = useState(() => plan(film, SAY, "photo")), shared = useRef<Show<Step>>(undefined);
  const press = useRef<Press>(undefined), closed = useRef<number>(undefined); // the click or drag the teacher is about to answer, and since when the box is closed. Both outlive a dropped connection, like the ones below.
  const moved = useRef(false), helped = useRef(false), praised = useRef(0), boxAt = useRef<Spot>([0, 0]), [aside, setAside] = useState(0), rewind = useRef<Rewind>(undefined), drag = useRef<number>(undefined); // `drag`: when they last moved the box

  // The visitor's own photo. It goes through the same computer, or a fresh one.
  const own = useOwn({
    phone, around: film.last && colourAt(film.last, GREY, 2),
    address: () => shared.current!.turnNow.current?.address, screen: () => live()?.pixels(), settled: (moment) => !!live()?.settled(moment), shows: (moment) => !!live()?.shows(moment), late: () => live()?.late ?? 0,
    open: () => { const now = live()?.pixels(); return !now || boxOpen(now, signs); },
    follow: (stage, h) => { if (stage === "open Levels") boxAt.current = [0, 0]; shared.current!.point(stage, h && { x: h[0], y: h[1], down: !!h[2] }); },
    another: () => shared.current!.another(), saved: () => shared.current!.mark({ x: 0, y: 0, colour: "photo" }, false), voice: () => shared.current!.speaking.current,
  }), { now: ownNow, reopen } = own;
  const live = () => shared.current?.live.current, theirs = () => !ownNow.current.at || ownNow.current.at === "yours";

  const show = shared.current = useShow<Step>(film, beats, {
    first: "click", opening: opening(phone), instead: INSTEAD(phone), plea: "I’m stuck in a photo program. Open this, and show me where to click:", looks: { ...LOOK, first: LOOK.click }, ring: RING,
    doing: own.at && `own ${own.at}`, wall: own.at === "pick", needs: () => !!ownNow.current.at, touch: theirs,
    busy: () => ["sending", "teaching", "saving"].includes(ownNow.current.at!), quiet: () => (ownNow.current.at === "pick" ? 90_000 : 30_000),
    begin() {
      press.current = closed.current = drag.current = undefined; moved.current = helped.current = false; boxAt.current = [0, 0]; setAside(0);
      rewind.current = new Rewind((key) => live()?.control(key), signs, (moment) => !!live()?.settled(moment), () => shared.current!.speaking.current.busy());
      if (ownNow.current.at === "sending") return { step: "end", say: OWN.still, then: () => void own.send() }; // their photo has been waiting for this computer
    },
    pressed(p) {
      const before = press.current, mixed = !!before && !before.told;
      press.current = { ...p, was: mixed ? before.was : p.shape && colourAt(p.shape, SAIL), mixed, slow: mixed && before.slow && (live()?.late ?? 0) > 1500 };
    },
    snap: (spot) => (!ownNow.current.at && shared.current!.stepNow.current === "ok" && !moved.current && !closed.current && within(spot, NEAR_OK) ? [OK[0], OK[1]] : undefined),
    dropped: () => { const r = rewind.current; r?.hold(false); return r && !r.idle ? RETURNING : press.current?.slow ? onItsWay(phone) : ""; }, // the button goes, and nobody would hear that it was let go
    over: (more, late) => own.over(more ? OWN.anew(late ? "Time’s up." : "That computer is gone.") : undefined),
    leave: own.leave, see,
  });
  const { mode, inside, over, step, say, setStep, setSay, setAge, setBack, look, turns } = show;

  useEffect(() => {
    if ((mode !== "live" && mode !== "recording") || (own.at && own.at !== "yours")) return; // elsewhere it follows the teacher's hand
    const theBox = !own.at && (step === "ok" || step === "drag"); // wherever the visitor has dragged it
    look(own.at ? LOOK.click : theBox ? LOOK.ok + aside : LOOK[step] ?? LOOK.click, true, theBox && step === "ok");
  }, [mode, step, aside, own.at, look]);

  /** Lets the teacher answer what is on the real screen. */
  function see(l: Live, now: Pixels, seconds: number) {
    const theirPhoto = ownNow.current, { stepNow, speaking, mark } = shared.current!, p = press.current;
    if (theirPhoto.at) {
      const there = p?.dragged && box(boxAt.current, p); if (there) { boxAt.current = there; press.current = undefined; } // they moved the box, and that is no answer to the teacher
      setBack(own.watch(press.current) ? onItsWay(phone) : "");
      if ((theirPhoto.at === "yours" || theirPhoto.at === "pick") && theirPhoto.changed && theirPhoto.saved?.of !== theirPhoto.photo && seconds < LATE) own.save(true);
      return;
    }
    const wait = p ? performance.now() - p.at : 0, sail = colourAt(now, SAIL), colour = sailColour(sail), open = boxOpen(now, signs), back = rewind.current!;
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
      if (p.news && !p.marked && on && colour && open && (settled || !p.mixed) && !AFTER.has(stepNow.current)) { p.marked = true; mark({ x: on[0], y: on[1], colour }); }
    }
    if (AFTER.has(stepNow.current)) { back.look(now, colour === "pink"); setBack(back.say); } else setBack(p?.slow ? onItsWay(phone) : "");
    if (dragged && open) { boxAt.current = box(boxAt.current, p) ?? [0, 0]; setAside(boxAt.current[0]); }
    // Right after a drag the box may still be on its way across the photo, so the teacher looks again once it has arrived.
    if (clicked) drag.current = undefined; else if (dragged) drag.current = p.at;
    const arrived = drag.current !== undefined && !dragged && l.settled(drag.current); if (arrived) drag.current = undefined;
    const okay: Spot = [OK[0] + boxAt.current[0], OK[1] + boxAt.current[1]], hidden = !within(okay, { x: 10, y: 0, w: 1260, h: 715 });
    const next = open || gone ? coach(stepNow.current, { colour, boxOpen: open, reset: clicked && open && colour === "pink" && dim(sail), clicked, place, rested: performance.now() - praised.current > REST && !speaking.current.busy(), dragged: dragged || (arrived && stepNow.current === "click"), moved: moved.current || helped.current, hidden, undone: back.undone, cancelled: gone && back.idle && colour === "pink" && dim(sail) && performance.now() - closed.current! < 6000 }, phone) : undefined;
    moved.current ||= dragged;
    if (dragged) press.current = undefined;
    if (next) { if (next.step === "see") praised.current = performance.now(); setStep(next.step); setSay(next.say); setAge(undefined); talk.clear(); } else if (missed && !clicked) setSay(MISSED);
    // Nobody loses their turn over a closed box. If the teacher can't open it again, what the coach said stands.
    if (next?.step === "lost") void reopen(open ? OWN.reset : OWN.closed, WHITE, open || dim(sail) ? [] : UNDO).then((ok) => {
      if (!ok) return;
      press.current = closed.current = drag.current = undefined; moved.current = false; boxAt.current = [0, 0]; setAside(0); setStep("click"); setSay(opening(phone));
    });
  }

  /** In the recording a click shows what the real program did when we clicked a dot like that one. */
  const inRecording = async (spot: Spot) => {
    const on = onPhoto(spot);
    if (!on) return setSay("The recording only answers clicks on the photo.");
    const place = placeAt(on), red = Math.hypot(spot[0] - FILMED.jacket[0], spot[1] - FILMED.jacket[1]) < 24;
    const colour: Colour = !blind && film.last ? dropper(colourAt(film.last, [Math.round(spot[0]), Math.round(spot[1])], 2)) : red ? "green" : place === "sea" ? "other" : "white";
    const was = await picture(`after-${likeness(colour, place)}`).catch(() => undefined);
    if (show.modeNow.current !== "recording") return;
    talk.clear();
    if (!was) return setSay(`That answer didn’t load. Check your connection and ${phone ? "tap" : "click"} again.`);
    film.canvas.getContext("2d")!.drawImage(was.image, 0, 0); show.setAnswered(true);
    setSay(`${reply(colour, place)}${colour === "white" ? " The real program did this when we filmed it." : ""}`);
  };
  /** For visitors without a mouse or a finger: the page clicks for them. */
  const help = () => {
    if (mode === "recording") return void inRecording(SAIL);
    const l = live(), shape = l?.pixels(), spot = step === "ok" ? OK : SAIL; if (!l || !shape) return;
    helped.current = true; const at = show.touched.current = performance.now();
    press.current = { at, dragged: false, spot, shape, was: colourAt(shape, SAIL), mixed: false };
    l.click(spot); l.knock();
  };
  const hold = (on: boolean) => { if (on) show.touched.current = performance.now(); rewind.current?.hold(on); };

  const snag: Snag | undefined = own.at ? (own.at === "yours" && !own.tried && inside ? "own" : undefined) : mode === "recording" ? (show.answered || show.ready ? undefined : "click") : inside && !show.back ? (step === "click" && say === COVERED ? "drag" : stuckAt(step)) : undefined;
  const talk = useTalk(show, {
    words: own.at === "pick" || own.at === "sending" || (own.at && !over) ? own.say : undefined, alone: own.at === "saved", snag, tip: (at) => tip(at, phone),
    ring: (at) => { const [x, y] = boxAt.current; return at === "click" ? { x: SAIL[0], y: SAIL[1], rx: 74, ry: 62 } : at === "drag" ? { x: LEVELS.x + x + LEVELS.w / 2, y: LEVELS.y + y + LEVELS.bar / 2, rx: 210, ry: 27 } : at === "ok" ? { x: OK[0] + x, y: OK[1] + y, rx: 46, ry: 27 } : undefined; },
    skipped: SKIPPED(phone), nobody: SAY["leader, no computer"], notes: NOTES, lines: LINE, book: "GIMP’s manual",
  });
  const { hint, unsure, voice } = talk, { clicks, mine, sea, more, manual, scene, left, mate } = show;
  const waits = !!own.photo && own.saved?.of !== own.photo, lesson = !own.at, all = clicks ? clicks.totals.pink + clicks.totals.white + clicks.totals.green + clicks.totals.other : 0; // `waits`: a photo that hasn't been brought back yet
  const helper = mode === "recording" || (inside && lesson && step === "click") ? `${phone ? "Tap" : "Click"} the sail for me` : inside && lesson && step === "ok" && !moved.current ? "Press OK for me" : "";
  const finish = <button className="quiet" onClick={show.wrap}>Finish</button>;
  return (
    <Frame show={show} talk={talk} title="Bring back an old photo" kind={own.at === "teaching" ? "teaching" : ""} lends={lesson || own.at === "yours"} recording={(spot) => void inRecording(spot)} next={after("photo")}
      ring={<Ring at={RING}><path className="trace" pathLength="1" d={trace} /></Ring>} leader={<img src="/film/photo.jpg" alt="" hidden />} small={own.at === "saved" && own.saved && !own.making && <small>{size(own.saved)}</small>}
      buttons={own.at && own.at !== "saved" && !over && !inside ? <button className="quiet" onClick={show.wrap}>Never mind</button>
        : own.at ? <>
          {own.at === "pick" && <button className="quiet" onClick={own.back}>Back</button>}
          {own.at === "yours" && own.tried && <button className={own.changed ? "" : "quiet"} onClick={() => own.save()}>Save my photo</button>}
          {own.at === "yours" && own.kept && left > REDO && <button className="quiet" onClick={() => void own.redo()}>Try another spot</button>}
          {(own.at === "saved" || own.at === "pick") && own.saved && <Keep saved={own.saved} making={own.making} phone={phone} quiet={own.at === "pick" ? "quiet" : ""} />}
          {own.photo && own.at !== "pick" && own.at !== "saving" && (!over || more) && <button className="quiet" onClick={own.pick}>Another photo</button>}
          {(own.at === "yours" || own.at === "saved") && finish}
          {own.at === "yours" && <Stuck talk={talk} />}
        </> : <>
          <Watching show={show} />
          {inside && !sea && (step === "undo" || step === "old") && <button className="hold" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); }} onLostPointerCapture={() => hold(false)} onContextMenu={(e) => e.preventDefault()} // a slipping thumb keeps its hold, and a long press opens no menu
            onKeyDown={(e) => { if (e.code === "Space" && !e.repeat) hold(true); }} onKeyUp={(e) => { if (e.code === "Space") hold(false); }}>Hold to undo everything</button>}
          <Ready show={show} />
          <Stuck talk={talk} />
          {helper && <button className={`quiet${hint ? "" : " helper"}`} onClick={help}>{helper}</button>}
          <Friend show={show} talk={talk} end={step === "end"} />
          {inside && step === "end" && !sea && <button onClick={own.pick}>Do this to your own photo</button>}
          {over && own.saved && <Keep saved={own.saved} making={own.making} phone={phone} />}
          {over && more && <button className={own.saved ? "quiet" : ""} onClick={waits ? own.next : own.pick}>{waits ? "Go on with your photo" : own.saved ? "Another photo" : "Bring back your own photo"}</button>}
          <Wall show={show} end={step === "end"} what="See everyone’s clicks" />
          {((inside && AFTER.has(step)) || (mode === "recording" && show.answered)) && finish}
          <Again show={show} talk={talk} lost={step === "lost"} done={AFTER.has(step)} />
        </>}>
      {scene.name === "photo" && mode === "film" && <img className="card photo" src="/film/photo.jpg" alt="A sailing boat in 1973. The whole photo has faded to pink." />}
      {sea && mode !== "film" && lesson && <Sea clicks={clicks} mine={mine} />}
      {over && !sea && lesson && <Credits visit={show.visit.current} spoken={voice.spoken()} friend={mate.met()}
        first={[["Photograph", "Mike Lien", "June 1973. US National Archives"], ["Program", "GIMP 3.2.8", show.visit.current.number ? "free, and the real one" : "free, and here in a recording"]]}
        last={[
          manual && ["To do this at home", <a href="/about#own" target="_blank">The steps, one by one</a>, `with GIMP’s own manual, as Firecrawl read it on ${new Date(manual.readAt).toLocaleDateString("en", { day: "numeric", month: "long" })}`],
          own.saved && ["The other photograph", "Yours", "wiped here, yours to keep"],
          !!all && ["The sea", `${all.toLocaleString("en")} click${all === 1 ? "" : "s"}`, "by everyone who was here"],
        ]} />}
      {own.at === "pick" && <Pick take={own.take} open={() => { show.touched.current = performance.now(); }} count={clicks?.totals.photo ?? 0} />}
      {own.at === "sending" && <Sending photo={own.reading ? undefined : own.photo} />}
      {own.at === "saved" && own.saved && <Compare saved={own.saved} />}
    </Frame>
  );
}
