// The lesson with the guest list: one button in LibreOffice sorts whole rows, the other only the names, and then somebody else has the nut allergy.
import { useEffect, useRef, useState } from "react";
import { APART, BOX, FOODS, GUESTS, LETTER, LINE, LOOK, MANUAL, NEAR, NOTES, rowAt, SAY, SKIPPED, SORT, TITLE, TOGETHER, UNDO, type Spot } from "../../lessons/guest-list";
import { Credits } from "../credits/Credits";
import { after } from "../../lessons/shelf";
import type { Pixels } from "../live/compare";
import type { Snag } from "../live/desk";
import type { Live } from "../live/live";
import { phone } from "../player/excuses";
import type { Film } from "../player/film";
import { Again, Frame, Friend, Ready, Ring, type Round, Stuck, Wall, Watching } from "../player/Frame";
import { picture } from "../player/pictures";
import { plan, type Press, type Show, useShow } from "../player/useShow";
import { useTalk } from "../player/useTalk";
import { onItsWay } from "../player/words";
import { Name, Party, Poll } from "./Cards";
import { AGAIN, coach, DARE, EXCEL, FAILED, FILMED, FIRST, GONE, INSTEAD, letter, MISSED, mixed, NAME, ONCE_MORE, OPENING, OTHER, PUT_BACK, TOO_FAR, type Step, stuckAt, tip, WHOLE, WRITING } from "./coach";
import { atHome, picked, run, TeachersHand } from "./hand";
import { asking, has, judge, learn, mine as myRow, read, type Known } from "./read";

const STEADY = 300, REST = 5000, LOST = 8000, FAR = 1000, SURE = 1500; // ms: for how long the list must look the same before the teacher speaks about it, how long an answer is left alone, when the teacher puts back what can't be read, when, if the visitor has undone too much, and how long the question must be gone before nobody has answered it
const row = (n: number): Round => ({ x: 206, y: rowAt(n) + 15, rx: 196, ry: 25 }), around = ([x, y]: Spot, rx: number, ry: number): Round => ({ x, y, rx, ry });
const within = ([x, y]: Spot, b: { x: number; y: number; w: number; h: number }) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
/** Where a thumb may land for each step's own target. */
const TARGETS: Partial<Record<Step, { at: Spot; w: number; h: number; ring: Round }>> = {
  arrow: { at: UNDO, w: 40, h: 56, ring: around(UNDO, 30, 27) }, letter: { at: LETTER, w: 156, h: 44, ring: around(LETTER, 88, 20) }, sort: { at: SORT, w: 36, h: 56, ring: around(SORT, 28, 27) },
};

export function List({ film }: { film: Film }) {
  const [beats] = useState(() => plan(film, SAY, "party")), shared = useRef<Show<Step>>(undefined);
  const base = useRef<Known>(undefined), known = useRef<Known>(undefined), you = useRef(false); // what the names look like, without and with the visitor's own, and whether that one is on the list
  const press = useRef<Press & { told?: boolean; slow?: boolean }>(undefined), seen = useRef({ key: "", since: 0 }), said = useRef(0), counted = useRef(false), excel = useRef(false);
  const hand = useRef<TeachersHand>(undefined), redo = useRef<() => void>(undefined), before = useRef<ImageBitmap>(undefined); // the teacher's hand while it is at work, and what it has to begin again because the line broke. And the recording before anybody clicked in it
  const [doing, setDoing] = useState<"own name" | "own hand">(), doingNow = useRef(doing), [bad, setBad] = useState(false), [nuts, setNuts] = useState<number>(), [mineAt, setMineAt] = useState<number>(), [card, setCard] = useState(NAME); // `bad`: they have seen what the other button does. `nuts`, `mineAt`: rows that get a ring
  const at = (d: typeof doing) => { doingNow.current = d; setDoing(d); }, live = () => shared.current?.live.current;
  const forget = () => { hand.current?.stop(); hand.current = redo.current = press.current = undefined; at(undefined); };

  const show = shared.current = useShow<Step>(film, beats, {
    first: "choose", opening: OPENING, instead: INSTEAD(phone), plea: "I’m stuck in a spreadsheet. Open this, and show me where to click:", looks: { ...LOOK, first: LOOK.open },
    doing, needs: () => false, touch: () => !doingNow.current, busy: () => doingNow.current === "own hand", quiet: () => (doingNow.current === "own name" ? 90_000 : 30_000),
    begin() { forget(); base.current ??= learn(film.last!); known.current = base.current; you.current = excel.current = false; seen.current = { key: "", since: 0 }; setBad(false); setNuts(undefined); setMineAt(undefined); return undefined; },
    pressed(p) { press.current = p; },
    snap(spot) {
      const now = live()?.pixels(), step = shared.current!.stepNow.current, t = TARGETS[step]; if (!now) return;
      if (asking(now)) return within(spot, NEAR) && atHome(now, film.last!) ? (spot[0] < NEAR.between ? TOGETHER : APART) : undefined;
      return t && within(spot, { x: t.at[0] - t.w / 2, y: t.at[1] - t.h / 2, w: t.w, h: t.h }) ? t.at : undefined;
    },
    dropped() { hand.current?.stop(); return press.current?.slow ? onItsWay(phone) : ""; },
    over: forget, leave: forget, see,
  });
  const { mode, inside, over, step, setStep, setSay, setAge, setBack, look } = show;
  useEffect(() => { if ((mode === "live" || mode === "recording") && !doing) look(LOOK[step] ?? 0, true); }, [mode, step, doing, look]);

  /** The next words, and with them the next step. */
  const go = (to: Step, words: string) => { setStep(to); setSay(words); setAge(undefined); talk.clear(); said.current = performance.now(); };
  /** The teacher's hand does something on the visitor's computer. If the line breaks meanwhile, it begins again later. */
  const work = async <T,>(what: (h: TeachersHand) => Promise<T>, then: (done: T) => void) => {
    hand.current?.stop(); at("own hand"); setNuts(undefined); setMineAt(undefined); press.current = undefined; redo.current = () => void work(what, then);
    const h = hand.current = new TeachersHand({ live, film: film.last!, show: (x, y, down) => shared.current!.point("", { x, y, down }), speaks: () => shared.current!.speaking.current.busy() }, known.current!, you.current), done = await run(what(h).then(async (is) => { await h.heard(); return { is }; }));
    if (hand.current !== h) return;
    hand.current = undefined; if (!done) return; // see `redo`
    redo.current = undefined; at(undefined); seen.current = { key: "", since: 0 }; then(done.is);
  };
  const ask = (words: string) => work((h) => h.ask(), (ok) => (ok ? go("choose", words) : go("gone", GONE)));
  const write = (name: string, food: string) => {
    known.current = base.current; you.current = false; setSay(WRITING);
    void work((h) => h.write(name, food), (now) => { if (!now) { setCard(FAILED); return at("own name"); } known.current = now; you.current = true; go("letter", letter(phone)); });
  };
  const invite = (words = NAME) => { setCard(words); setNuts(undefined); at("own name"); };

  /** Lets the teacher answer what is on the real screen. */
  function see(l: Live, now: Pixels) {
    if (hand.current) return;
    if (redo.current) return redo.current(); // the line is back
    if (doingNow.current) return;
    const { stepNow, speaking, mark } = shared.current!, t = performance.now(), p = press.current, was = stepNow.current;
    const list = read(now, known.current!), asks = asking(now), state = judge(list, you.current), blue = picked(now), key = `${asks} ${state} ${blue}`;
    if (seen.current.key !== key) seen.current = { key, since: t };
    const quiet = t - seen.current.since, settled = !!p && !p.told && l.settled(p.at);
    if (p && !p.told && !settled && Math.min(t - p.at, l.late) > 1500) p.slow = true;
    const place = you.current ? myRow(list, known.current!) : 0, told = quiet > STEADY && l.shows(seen.current.since) && (was !== "choose" || state !== "start" || (p && !p.told ? settled : quiet > SURE)); // on a slow line the question goes away before the sorted list is here
    const answer = told ? coach(was, { asking: asks, state, picked: blue, you: you.current, nuts: has(list, "nuts"), place, names: list.names, rested: t - said.current > REST && !speaking.current.busy() }, phone) : undefined;
    if (answer || settled) { if (p) { p.told = true; p.slow = false; } }
    setBack(p?.slow ? onItsWay(phone) : "");
    if (answer) {
      go(answer.step, answer.say);
      if (was === "choose" && !counted.current && (state === "together" || state === "apart")) { counted.current = true; mark({ x: 0, y: 0, colour: state }); }
      setNuts(answer.step === "apart" || answer.step === "together" ? list.foods.indexOf("nuts") + 1 : undefined); setMineAt(answer.step === "placed" ? place : undefined);
      if (answer.step === "apart") setBad(true);
      if (answer.then === "ask") void ask(answer.step === was ? OPENING : OTHER);
    } else if (settled && asks && was === "choose" && !within(p.spot, BOX)) setSay(FIRST);
    else if (was === "placed" && !excel.current && t - said.current > REST && !speaking.current.busy()) { excel.current = true; setMineAt(undefined); setSay(EXCEL); }
    else if (state === "unclear" && !asks && Math.min(quiet, t - shared.current!.touched.current) > (was === "arrow" || was === "apart" ? FAR : LOST) && !["together", "placed", "gone"].includes(was)) { // they did something that isn't part of the lesson
      if (you.current && judge(list) === "start") return invite(AGAIN);
      const own = you.current, undid = was === "arrow" || was === "apart"; setSay(undid ? TOO_FAR : PUT_BACK); void (own ? work((h) => h.back(), (ok) => (ok ? go("letter", letter(phone)) : go("gone", GONE))) : ask(undid ? OTHER : OPENING));
    }
  }

  /** In the recording a click on one of the two buttons shows what the real program did when we clicked it. */
  const inRecording = async (spot: Spot) => {
    const pen = film.canvas.getContext("2d")!;
    if (step === "apart") { pen.drawImage(before.current!, 0, 0); return go("choose", OTHER); }
    if (step !== "choose") return;
    if (!within(spot, NEAR)) return setSay(MISSED(phone));
    const is = spot[0] < NEAR.between ? "together" : "apart", was = await picture(`list-${is}`).catch(() => undefined);
    if (show.modeNow.current !== "recording") return;
    if (!was) return setSay(`That answer didn’t load. Check your connection and ${phone ? "tap" : "click"} again.`);
    before.current ??= await createImageBitmap(film.canvas); pen.drawImage(was.image, 0, 0); show.setAnswered(true); go(is, is === "together" ? `${WHOLE} ${FILMED}` : mixed());
  };
  /** For visitors without a mouse or a finger: the page clicks for them. */
  const help = () => {
    if (mode === "recording") return void inRecording(TOGETHER);
    const l = live(), spot = step === "choose" ? TOGETHER : TARGETS[step]?.at; if (!l || !spot) return;
    if (step === "choose") counted.current = true; // that was the page's choice
    press.current = { at: show.touched.current = performance.now(), dragged: false, spot }; l.click(spot); l.knock();
  };

  const snag: Snag | undefined = doing || show.back ? undefined : mode === "recording" ? (show.answered || show.ready ? undefined : "choose") : inside ? stuckAt(step) : undefined;
  const talk = useTalk(show, {
    words: doing === "own name" && inside ? card : undefined, snag, tip: (at) => tip(at, phone), ring: (at) => TARGETS[at as Step]?.ring, // no ring for the choice: that would give it away
    skipped: SKIPPED, nobody: SAY["leader, no computer"], notes: NOTES, lines: LINE, book: "LibreOffice’s help",
  });
  const { hint, voice } = talk, { clicks, mine, sea, manual, scene, mate } = show, { together = 0, apart = 0 } = clicks?.totals ?? {}, done = step === "together" || step === "placed", first = together + apart;
  const helper = doing || !(inside || mode === "recording") ? "" : step === "choose" ? "Press “Extend selection” for me" : step === "arrow" ? "Undo it for me" : step === "letter" ? "Press the letter A for me" : step === "sort" ? "Press Sort for me" : "";
  const ring = inside && !hint && !show.back ? (step === "arrow" ? TARGETS.arrow!.ring : nuts ? row(nuts) : mineAt ? row(mineAt) : undefined) : mode === "recording" && step === "apart" ? row(GUESTS.indexOf(FOODS.nuts) + 2) : undefined;
  return (
    <Frame show={show} talk={talk} title={TITLE} kind={doing === "own hand" ? "list teaching" : "list"} lends={!doing} recording={(spot) => void inRecording(spot)} on={ring && <Ring key={`${ring.x} ${ring.y}`} at={ring} />} next={after("list")}
      buttons={doing === "own name" && inside ? <><button form="row14">Write me in</button><button className="quiet" onClick={() => at(undefined)}>Back</button></> : doing && inside ? null : <>
        <Watching show={show} />
        <Ready show={show} />
        {inside && step === "together" && !sea && <><button onClick={() => invite()}>Add my name</button>{!bad && <button className="quiet" onClick={() => { setSay(ONCE_MORE); void ask(DARE); }}>Try the other button</button>}</>}
        {mode === "recording" && step === "apart" && <button onClick={() => void inRecording(UNDO)}>Undo that</button>}
        <Stuck talk={talk} />
        {helper && <button className={`quiet${hint ? "" : " helper"}`} onClick={help}>{helper}</button>}
        <Friend show={show} talk={talk} end={step === "placed"} />
        <Wall show={show} end={phone ? step === "placed" : done} what="See everyone’s first try" />{/* a phone has no room for it beside the two buttons above */}
        {((inside && done) || (mode === "recording" && show.answered && step !== "choose")) && <button className="quiet" onClick={show.wrap}>Finish</button>}
        {over && <a className="button" href="/poster">Next: a word behind a sail</a>}
        <Again show={show} talk={talk} lost={step === "gone"} done={done} />
      </>}>
      {scene.name === "party" && mode === "film" && <Party />}
      {sea && mode !== "film" && <Poll clicks={clicks} mine={mine} />}
      {over && !sea && <Credits visit={show.visit.current} spoken={voice.spoken()} friend={mate.met()}
        first={[["Guests", "Twelve friends", "and none of them is real"], ["Program", "LibreOffice Calc", show.visit.current.number ? "free, and the real one" : "free, and here in a recording"]]}
        last={[
          ["In Excel", "“Expand the selection”", "is what the good button says there"],
          manual?.lines.some((l) => l.step in MANUAL) && ["To do this at home", <a href="/about#list" target="_blank">The steps, one by one</a>, `with LibreOffice’s own help, as Firecrawl read it on ${new Date(manual.readAt).toLocaleDateString("en", { day: "numeric", month: "long" })}`],
          !!first && ["The party", `${first.toLocaleString("en")} first ${first === 1 ? "try" : "tries"}`, "by everyone who was here"],
        ]} />}
      {doing === "own name" && inside && <Name write={write} />}
    </Frame>
  );
}
