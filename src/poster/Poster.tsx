// The lesson with the sail: a year stands in front of a sail, and one click on an arrow puts it behind. Then the visitor does the same with a word of their own, and keeps the poster.
import { useEffect, useRef, useState } from "react";
import { DOWN, HOLD, LET_GO, LINE, LOOK, MANUAL, NEAR, NOTES, PHOTO, SAY, SKIPPED, TITLE, UP, type Spot } from "../../lessons/poster";
import { after } from "../../lessons/shelf";
import { Credits } from "../credits/Credits";
import type { Pixels } from "../live/compare";
import type { Snag } from "../live/desk";
import type { Live } from "../live/live";
import { Darkroom } from "../photo/own/darkroom";
import { phone } from "../player/excuses";
import type { Film } from "../player/film";
import { Again, Frame, Friend, Ready, Ring, type Round, Stuck, Wall, Watching } from "../player/Frame";
import { picture } from "../player/pictures";
import { plan, type Press, type Show, useShow } from "../player/useShow";
import { useTalk } from "../player/useTalk";
import { onItsWay } from "../player/words";
import { berth, Fleet, Keep, made, type Made, Mine, useForget, Word } from "./Cards";
import { coach, FAILED, GONE, INSTEAD, LATE, MISSED, OPENING, OUT, PUT_BACK, RECORDED, REDO, SAVED, SAVING, STACKED, type Step, stuckAt, tip, UNDER, WORD, WRITING, WRONG, YOURS } from "./coach";
import { learn, read, type Known } from "./read";

const STEADY = 300, REST = 3000, LOST = 7000, ASTRAY = 1200, NEARLY = 14, PULLED = 12; // ms: for how long the pile must look the same before the teacher speaks about it, how long an answer is left alone, when the teacher puts back what can't be read, and when, if it was the wrong layer. And how many seconds before the end the poster is saved
const around = ([x, y]: Spot): Round => ({ x, y, rx: 27, ry: 22 }), RINGS: Partial<Record<Step, Round>> = { lower: around(DOWN), dare: around(DOWN), raise: around(UP) };
const within = ([x, y]: Spot, b: { x: number; y: number; w: number; h: number }) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
const DONE: Step[] = ["there", "dare", "stacked", "yours"];
type Doing = "own word" | "own writing" | "own pile" | "own saving" | "own poster";
type Filmed = "front" | "behind" | "under" | "pulled";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Poster({ film }: { film: Film }) {
  const [beats] = useState(() => plan(film, SAY, "poster")), shared = useRef<Show<Step>>(undefined), known = useRef<Known>(undefined);
  const press = useRef<Press & { told?: boolean; slow?: boolean }>(undefined), seen = useRef({ key: "", since: 0 }), said = useRef(0), counted = useRef(false), job = useRef(0);
  const [doing, setDoing] = useState<Doing>(), doingNow = useRef(doing), [card, setCard] = useState(WORD), [word, setWord] = useState(""), wordNow = useRef(word), [poster, setPoster] = useState<Made>(), kept = useRef(false); // `word`: their own, once it is on the poster. `kept`: it is saved as it is now
  const [shows, setShows] = useState<Filmed>("front"), first = useRef<ImageBitmap>(undefined); // in the recording: which picture of the real program is on. And how it began
  useForget(poster);
  const at = (d?: Doing) => { doingNow.current = d; setDoing(d); }, own = (w: string) => { wordNow.current = w; setWord(w); }, live = () => shared.current?.live.current;
  const forget = () => { job.current++; press.current = undefined; at(undefined); };

  const show = shared.current = useShow<Step>(film, beats, {
    first: "lower", opening: OPENING(phone), instead: INSTEAD(phone), plea: "I’m stuck in a photo program. Open this, and show me where to click:", looks: { ...LOOK, first: LOOK.open },
    doing, needs: () => false, touch: () => !doingNow.current, busy: () => !!doingNow.current && doingNow.current !== "own word" && doingNow.current !== "own poster", quiet: () => (doingNow.current === "own word" ? 90_000 : 30_000),
    begin() { forget(); known.current ??= learn(film.last!); own(""); setPoster(undefined); kept.current = false; seen.current = { key: "", since: 0 }; return undefined; },
    pressed(p) { press.current = p; kept.current = false; },
    snap(spot) { const now = live()?.pixels(); return now && within(spot, NEAR) && read(now, known.current!).state !== "unclear" ? (spot[0] < NEAR.between ? UP : DOWN) : undefined; },
    dropped: () => (press.current?.slow ? onItsWay(phone) : ""),
    over: forget, leave() { forget(); own(""); setShows("front"); }, see,
  });
  const { mode, inside, over, step, setStep, setSay, setAge, setBack, look } = show;
  useEffect(() => { if ((mode === "live" || mode === "recording") && !doing) look(LOOK[step] ?? LOOK.pull, true); }, [mode, step, doing, look]);

  /** The next words, and with them the next step. */
  const go = (to: Step, words: string) => { setStep(to); setSay(words); setAge(undefined); talk.clear(); said.current = performance.now(); };
  /** Something for GIMP itself to do, in the darkroom of the visitor's computer. If the line breaks, it begins again. */
  const work = async (what: Doing, jobs: object[], then: (body?: Uint8Array<ArrayBuffer>) => void, failed: () => void) => {
    const me = ++job.current, mine = () => me === job.current; at(what); press.current = undefined;
    for (let tries = 0; mine(); tries++) {
      const address = show.turnNow.current?.address; if (!address) return; // the computer is gone, and the page says so
      const room = new Darkroom(address);
      try {
        let body: Uint8Array<ArrayBuffer> | undefined; for (const j of jobs) { ({ body } = await room.job(j)); if (!mine()) return; }
        for (const from = performance.now(); mine() && !live()?.shows(from) && performance.now() - from < 10_000;) await wait(100); // on a slow line the picture is behind
        while (mine() && show.speaking.current.busy()) await wait(100);
        if (!mine()) return;
        seen.current = { key: "", since: 0 }; press.current = undefined; at(undefined); return then(body);
      } catch (e) { console.warn((e as Error).message); if (mine() && tries > 1) { at(undefined); return failed(); } await wait(1500); } finally { room.close(); }
    }
  };
  const write = (w: string, first: object[] = [], words = WRITING) => { setSay(words); kept.current = false; void work("own writing", [...first, { do: "word", text: w }], () => { own(w); go("yours", YOURS); }, () => { setCard(FAILED); at("own word"); }); };
  /** The pile as the teacher left it. Whoever had a word of their own on it gets that back too. */
  const again = (words: string) => { if (wordNow.current) return write(wordNow.current, [{ do: "again" }], words); setSay(words); void work("own pile", [{ do: "again" }], () => go("lower", REDO(phone)), () => go("gone", GONE)); };
  const save = (late = false) => { setSay(late ? LATE : SAVING); void work("own saving", [{ do: "save" }], (body) => { kept.current = true; setPoster(made(body!)); setSay(YOURS); setCard(SAVED); at("own poster"); }, () => go("yours", FAILED)); };
  const invite = () => { setCard(WORD); at("own word"); };

  /** Lets the teacher answer what is on the real screen. */
  function see(l: Live, now: Pixels, seconds: number) {
    if (doingNow.current) return;
    const { stepNow, speaking, mark, touched } = shared.current!, t = performance.now(), p = press.current, was = stepNow.current;
    if (seconds < NEARLY && was === "yours" && !kept.current) return save(true);
    const { held, ...pile } = read(now, known.current!), key = `${pile.state} ${pile.still} ${pile.share.toFixed(2)}`;
    if (seen.current.key !== key) seen.current = { key, since: t };
    const quiet = t - seen.current.since, settled = !!p && !p.told && l.settled(p.at);
    if (p && !p.told && !settled && Math.min(t - p.at, l.late) > 1500) p.slow = true;
    // Nobody is told off while they still hold the mouse button: the word counts once they have let go, or once it lies still for a while.
    const told = quiet > STEADY && l.shows(seen.current.since) && (!p || p.told ? quiet > REST || was !== "pull" : settled);
    const answer = told ? coach(was, { ...pile, dragged: !!p && !p.told && (p.dragged || Math.hypot(...(p.by ?? [0])) > PULLED) && within([p.spot[0] - (p.by?.[0] ?? 0), p.spot[1] - (p.by?.[1] ?? 0)], PHOTO), own: !!wordNow.current, rested: t - said.current > REST && !speaking.current.busy() }, phone) : undefined;
    if (p && settled) p.slow = false;
    if (p && (answer || (settled && told))) p.told = true; // not before the pile has stood still for long enough to be judged, or the teacher says nothing about it
    setBack(p?.slow ? onItsWay(phone) : "");
    if (answer) {
      go(answer.step, answer.say);
      if (answer.step === "there" && !counted.current) { counted.current = true; mark({ ...berth(), colour: "poster" }); }
    } else if (was !== "gone" && told && !pile.still && held && held !== "word" && p?.dragged && t - touched.current > ASTRAY) again(WRONG);
    else if (was !== "gone" && (pile.state === "unclear" || !pile.still) && Math.min(quiet, t - touched.current) > (DONE.includes(was) ? 3 * LOST : LOST)) again(PUT_BACK); // they did something that isn't part of the lesson. Whoever is through with it may look around for longer
  }

  /** In the recording the arrows show what the real program did when we pressed them. */
  const inRecording = async (spot: Spot) => {
    const pen = film.canvas.getContext("2d")!, arrow = within(spot, NEAR) ? (spot[0] < NEAR.between ? "up" : "down") : within(spot, PHOTO) ? "pull" : "";
    const to: Filmed | undefined = arrow === "down" ? (shows === "front" ? "behind" : shows === "under" ? undefined : "under") : arrow === "up" ? (shows === "under" ? "pulled" : undefined) : arrow === "pull" && shows === "behind" ? "pulled" : undefined;
    if (!to) return arrow ? undefined : setSay(MISSED(phone));
    const is = await picture(`poster-${to}`).catch(() => undefined);
    if (show.modeNow.current !== "recording") return;
    if (!is) return setSay(`That answer didn’t load. Check your connection and ${phone ? "tap" : "click"} again.`);
    first.current ??= await createImageBitmap(film.canvas); pen.drawImage(is.image, 0, 0); show.setAnswered(true); setShows(to);
    if (to === "behind") go("pull", RECORDED(phone)); else if (to === "under") go("raise", UNDER(phone)); else go(shows === "under" ? "stacked" : "there", shows === "under" ? STACKED : OUT);
  };
  /** For visitors without a mouse or a finger: the page clicks and drags for them. */
  const help = async () => {
    const spot = step === "raise" ? UP : step === "pull" ? HOLD : DOWN; if (mode === "recording") return void inRecording(spot);
    const l = live(); if (!l) return;
    if (step === "pull") { for (let i = 0; i <= 12; i++) { l.mouse([Math.round(HOLD[0] + ((LET_GO[0] - HOLD[0]) * i) / 12), HOLD[1]], true); await wait(30); } l.mouse(LET_GO, false); } else l.click(spot);
    press.current = { at: show.touched.current = performance.now(), dragged: step === "pull", spot }; l.knock();
  };

  const snag: Snag | undefined = doing || show.back ? undefined : mode === "recording" ? (show.answered || show.ready ? undefined : "lower") : inside ? stuckAt(step) : undefined;
  const talk = useTalk(show, {
    words: (doing === "own word" || doing === "own poster") && inside ? card : undefined, snag, tip: (at) => tip(at, phone), ring: (at) => RINGS[at as Step],
    skipped: SKIPPED, nobody: SAY["leader, no computer"], notes: NOTES, lines: LINE, book: "GIMP’s manual",
  });
  const { hint, voice } = talk, { clicks, mine, sea, manual, scene, mate } = show, done = DONE.includes(step), sailed = clicks?.totals.poster ?? 0;
  const tiny = phone && innerHeight < 345; // a small phone held sideways has room for three buttons. A friend is still offered to whoever is stuck
  const helper = doing || !(inside || mode === "recording") ? "" : step === "lower" || step === "dare" || step === "raise" ? "Click it for me" : step === "pull" ? "Pull it for me" : "", ring = (inside || mode === "recording") && !doing && !hint && !show.back && !sea ? RINGS[step] : undefined;
  return (
    <Frame show={show} talk={talk} title={TITLE} kind="poster" lends={!doing} recording={(spot) => void inRecording(spot)} on={ring && <Ring key={`${ring.x} ${step}`} at={ring} />} next={after("poster")}
      buttons={doing === "own word" && inside ? <><button form="word">Put it there</button><button className="quiet" onClick={() => at(undefined)}>Back</button></>
        : doing === "own poster" && inside && poster ? <><Keep poster={poster} /><button className="quiet" onClick={() => at(undefined)}>Back to GIMP</button><button className="quiet" onClick={invite}>Another word</button><button className="quiet" onClick={show.wrap}>Finish</button></>
        : doing && inside ? null : <>
          <Watching show={show} />
          <Ready show={show} />
          {inside && step === "yours" && !sea && <button onClick={() => save()}>Keep this poster</button>}
          {inside && done && !sea && <button className={step === "yours" ? "quiet" : ""} onClick={invite}>{word ? "Another word" : "Put my own word there"}</button>}
          <Stuck talk={talk} />
          {helper && <button className={`quiet${hint ? "" : " helper"}`} onClick={() => void help()}>{helper}</button>}
          <Friend show={show} talk={talk} end={step === "yours" && !tiny} />
          {!(tiny && poster) && <Wall show={show} end={!phone && done} what="See everyone’s fleet" />}{/* a phone has no room for it beside the buttons above, and shows it with the credits */}
          {((inside && done) || (mode === "recording" && show.answered && step !== "pull" && step !== "raise")) && <button className="quiet" onClick={show.wrap}>Finish</button>}
          {over && poster && <Keep poster={poster} />}
          {over && <a className={`button${poster ? " quiet" : ""}`} href={after("poster").href}>Next: {after("poster").name}</a>}
          <Again show={show} talk={talk} lost={step === "gone"} done={done} />
        </>}>
      {scene.name === "poster" && mode === "film" && <img className="card photo" src="/film/poster.jpg" alt="A poster: a sailing boat in rough water, and the year 1973 in large orange numbers, half behind its sail." />}
      {sea && mode !== "film" && <Fleet clicks={clicks} mine={mine} />}
      {over && !sea && <Credits visit={show.visit.current} spoken={voice.spoken()} friend={mate.met()}
        first={[["Photograph", "Mike Lien", "June 1973. US National Archives. It was pink before our first lesson"], ["Program", "GIMP 3.2.8", show.visit.current.number ? "free, and the real one" : "free, and here in a recording"], ["Letters", "Caprasimo", "a free typeface, the one of this page"]]}
        last={[
          ["Elsewhere", "“Send Backward”", "is what PowerPoint, Word and Google Slides call that arrow"],
          manual?.lines.some((l) => l.step in MANUAL) && ["To do this at home", <a href="/about#poster" target="_blank">The steps, one by one</a>, `with GIMP’s own manual, as Firecrawl read it on ${new Date(manual.readAt).toLocaleDateString("en", { day: "numeric", month: "long" })}`],
          !!sailed && ["The fleet", `${sailed.toLocaleString("en")} ${sailed === 1 ? "boat" : "boats"}`, "by everyone who was here"],
        ]} />}
      {doing === "own word" && inside && <Word write={write} last={word} />}
      {doing === "own poster" && inside && poster && <Mine poster={poster} />}
    </Frame>
  );
}
