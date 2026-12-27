// A lesson that is a list of screens (lessons/kit.ts). The page looks which of them the real program shows, and the teacher says what belongs to it. Nothing here knows any one lesson.
import { useEffect, useMemo, useRef, useState } from "react";
import { inside as within, middle, stepOf, wayAt, words as said, type Kit, type Scene, type Spot, type Step, type Way } from "../../lessons/kit";
import { after } from "../../lessons/shelf";
import { Credits } from "../credits/Credits";
import type { Pixels } from "../live/compare";
import type { Snag } from "../live/desk";
import type { Live } from "../live/live";
import { Darkroom } from "../photo/own/darkroom";
import { phone } from "../player/excuses";
import type { Film } from "../player/film";
import { Again, Frame, Friend, Ready, Ring, type Round, Stuck, Watching } from "../player/Frame";
import { picture } from "../player/pictures";
import { plan, type Press, type Show, useShow } from "../player/useShow";
import { useTalk } from "../player/useTalk";
import { onItsWay } from "../player/words";
import type { Art } from "./art";
import { Keep, type Made, made, Own, useForget } from "./Cards";
import { play } from "./hand";
import { Needle, type Track, useHear } from "./hear";
import { nearest, type Pictures } from "./read";
import { Shelf } from "./Shelf";
import { FAILED, FILMED, GONE, LATE, PUT_BACK, UNLOADED } from "./words";

const STEADY = 300, REST = 3000, LOST = 7000, NEARLY = 14, LONG = 60, TEMPTED = 9000; // ms: for how long a screen must look the same before the teacher speaks about it, how long an answer is left alone, and when the teacher puts back what nobody knows. How many seconds before the end the visitor's work is saved, and from how many letters on an answer is too long for a small phone. And how long the teacher waits before he undoes something that they may want to hear
const w = (words: string) => said(words, phone), round = ({ x, y, w, h }: Way["on"]): Round => ({ x: x + w / 2, y: y + h / 2, rx: Math.max(24, w / 2 + 8), ry: Math.max(21, h / 2 + 7) }), wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Where the hand clicks, if it is one click. Only then may a thumb be moved there. */
const target = ({ do: [first, ...others] }: Way): Spot | undefined => (first[0] === "click" && !others.some(([what]) => what === "click" || what === "drag" || what === "double") ? [first[1] as number, first[2] as number] : undefined);
type Doing = "own hand" | "own words" | "own writing" | "own page" | "own saving" | "own file";

export function Lesson({ film, kit, art }: { film: Film; kit: Kit; art: Art }) {
  const { scenes, own, keep } = kit, full = (scene: string) => stepOf(kit.id, scene), bare = (step: string) => step.slice(kit.id.length + 1), sceneOf = (step: string): Scene => scenes[bare(step)] ?? { say: [] };
  const beats = useMemo(() => plan(film, kit.say, "card"), [film, kit]), shared = useRef<Show<string>>(undefined), known = useRef<Pictures>(undefined), read = useMemo(() => art.read ?? nearest(kit.watch), [art, kit]);
  const press = useRef<Press & { told?: boolean; slow?: boolean }>(undefined), seen = useRef({ is: undefined as string | undefined, since: 0 }), told = useRef(0), beatAt = useRef(0), [last, setLast] = useState(true), met = useRef(new Set<string>()), counted = useRef(new Set<string>()), job = useRef(0); // `beatAt`: which of the scene's sentences was the last. `last`: whether it was the last there is
  const [doing, setDoing] = useState<Doing>(), doingNow = useRef(doing), [card, setCard] = useState(""), [name, setName] = useState(""), nameNow = useRef(name), [file, setFile] = useState<Made>(), kept = useRef(false); // `name`: their own words, once they are on the page. `kept`: it is saved as it is now
  const [shows, setShows] = useState("start"); // in the recording: which screen of the real program is on
  useForget(file);
  const hear = useHear(kit.sound), theirs = useRef<{ now?: Promise<Blob>; before?: Blob }>({}), [heard, setHeard] = useState(false), [ready, setReady] = useState(true); // `theirs`: what their own program plays now, and what they had recorded. `ready`: there is something to send
  const at = (d?: Doing) => { doingNow.current = d; setDoing(d); }, write = (n: string) => { nameNow.current = n; setName(n); }, live = () => shared.current?.live.current;
  const forget = () => { job.current++; hear.stop(); press.current = undefined; at(undefined); };

  const show = shared.current = useShow<string>(film, beats, {
    first: full("start"), opening: w(scenes.start.say[0]), instead: w(kit.instead), plea: kit.plea, looks: { ...kit.looks, first: kit.looks.open ?? 0 }, ring: kit.ring, doing,
    needs: () => false, touch: () => !doingNow.current, busy: () => !!doingNow.current && doingNow.current !== "own words" && doingNow.current !== "own file", quiet: () => (doingNow.current === "own words" ? 90_000 : 30_000),
    begin() { forget(); write(""); setHeard(false); theirs.current = {}; setFile(undefined); kept.current = false; met.current = new Set(["start"]); seen.current = { is: undefined, since: 0 }; told.current = performance.now(); beatAt.current = 0; setLast(scenes.start.say.length === 1); void pictures(); return undefined; },
    pressed(p) { press.current = p; kept.current = false; if (kit.sound) hear.wake(); },
    snap(spot) { const is = seen.current.is; if (!is || is !== bare(shared.current!.stepNow.current)) return; const way = wayAt((scenes[is]?.ways ?? []).filter((x) => !x.only), spot, () => []); return way && target(way); },
    dropped: () => (press.current?.slow ? onItsWay(phone) : ""),
    over: forget, leave() { forget(); write(""); setShows("start"); }, see,
  });
  const { mode, inside, over, step, setStep, setSay, setAge, setBack, look } = show, scene = sceneOf(step);
  useEffect(() => { if ((mode === "live" || mode === "recording") && !doing) look((!last && scene.before !== undefined ? scene.before : scene.look) ?? 0, true, scene.low); }, [mode, scene, doing, look, last]);
  /** The pictures of all screens, by which the page knows them again. */
  const pictures = async () => { known.current ??= { start: film.last! }; for (const [name, s] of Object.entries(scenes)) if (!s.free && !known.current[name]) try { known.current[name] = await picture(`${kit.id}-${name}`); } catch { await wait(3000); } };
  useEffect(() => { if (film.last) void pictures(); }, [film.last, show.last]);

  /** The next words, and with them the next screen. `which`: only that sentence, and it is the last one. */
  const go = (to: string, words?: string) => { if (hear.now.current) hear.stop(); if (scenes[to].hear?.live) setHeard(false); if (kit.sound && scenes[to].hear?.live && shared.current!.modeNow.current === "live") { theirs.current.now = listen(); theirs.current.now.catch(() => {}); } const s = scenes[to], again = met.current.has(to); setStep(full(to)); setSay(words ?? w(again ? s.again ?? s.say.at(-1) ?? "" : s.say[0] ?? "")); beatAt.current = again || words !== undefined ? s.say.length : 0; setLast(again || words !== undefined || s.say.length < 2); setAge(undefined); talk.clear(); told.current = performance.now(); met.current.add(to); };
  const count = (what: string) => { if (counted.current.has(what)) return; counted.current.add(what); shared.current!.mark({ x: 0, y: 0, colour: what }); };
  /** What their own program would play now. */
  const listen = async () => { for (let tries = 1; ; tries++) { const address = show.turnNow.current?.address; if (!address) throw new Error("no computer, no sound"); const room = new Darkroom(address); try { return new Blob([(await room.job({ do: "hear" })).body!], { type: "audio/mpeg" }); } catch (e) { if (tries > 2) throw e; await wait(1000); } finally { room.close(); } } };
  /** The sound of a screen. `first`: as it was before. */
  const track = (at: string, first = false): Track | undefined => {
    const h = scenes[at]?.hear, { sound } = kit; if (!h || !sound) return; const own = !!scenes[at].free && !!h.live, filmed = async () => { const r = await fetch(`/film/${kit.id}-${first ? "tape" : h.file}.mp3`); if (!r.ok) throw new Error(`${r.status} for a sound`); return r.blob(); };
    return { spoken: !own, hush: own ? sound.yours : first || h.file === "tape" ? sound.hush : "…", get: () => (own && first ? Promise.resolve(theirs.current.before!) : h.live && !first && shared.current!.modeNow.current === "live" ? theirs.current.now ??= listen() : filmed()), done: () => { if (first) return; setHeard(true); told.current = performance.now(); if (h.then) { setSay(w(h.then)); beatAt.current = scenes[at].say.length; setLast(true); } } };
  };
  /** Their program's own Play button, or, where there is no program, the page. `first`: as it was before. */
  const hearIt = (first = false) => {
    const { sound } = kit, l = live(), real = mode === "live" && l && !first, it = track(mode === "recording" ? shows : bare(step), first); if (!sound || !it) return; show.touched.current = performance.now(); hear.wake();
    if (hear.on === "page") return hear.stop(); if (!real) return hear.play(it); l.click(hear.on ? sound.stop : middle(sound.play)); l.knock();
  };
  /** Something for the helper inside the visitor's computer. If the line breaks, it begins again. */
  const work = async (what: Doing, jobs: { do: string; text?: string; fresh?: boolean; sound?: Uint8Array<ArrayBuffer> }[], then: (body?: Uint8Array<ArrayBuffer>) => void, failed: () => void) => {
    const me = ++job.current, mine = () => me === job.current; at(what); press.current = undefined;
    for (let tries = 0; mine(); tries++) {
      const address = show.turnNow.current?.address; if (!address) return; // the computer is gone, and the page says so
      const room = new Darkroom(address);
      try {
        let body: Uint8Array<ArrayBuffer> | undefined; for (const { sound, ...j } of jobs) { ({ body } = await room.job(j, sound)); if (!mine()) return; }
        for (const from = performance.now(); mine() && !live()?.shows(from) && performance.now() - from < 10_000;) await wait(100); // on a slow line the picture is behind
        while (mine() && show.speaking.current.busy()) await wait(100);
        if (!mine()) return;
        seen.current = { is: undefined, since: performance.now() }; press.current = undefined; at(undefined); return then(body);
      } catch (e) { console.warn((e as Error).message); if (mine() && tries > 1) { at(undefined); return failed(); } await wait(1500); } finally { room.close(); }
    }
  };
  const put = (words: string, sound?: Uint8Array<ArrayBuffer>) => { setSay(w(own!.writing)); kept.current = false; if (sound) { theirs.current.before = new Blob([sound], { type: "audio/wav" }); setHeard(false); } void work("own writing", [sound ? { do: "own", sound } : { do: "own", text: words }], () => { write(words); met.current.delete("yours"); go("yours", w(own!.done)); }, () => { setCard(FAILED); at("own words"); }); };
  const back = useRef(0), again = (say?: string) => { if (say) setSay(say); void work("own page", [{ do: "again", fresh: back.current++ > 0 }], () => go("start"), () => go("gone", GONE)); }; // the second time the page is loaded anew. Without words, the teacher has already said that he does it
  const save = (late = false) => { setSay(late ? LATE : w(keep!.saving)); void work("own saving", [{ do: "save" }], (body) => { kept.current = true; setFile(made(body!, keep!)); setSay(w(own!.done)); setCard(w(keep!.saved)); at("own file"); }, () => go("yours", FAILED)); };
  const invite = () => { hear.stop(); setCard(w(own!.ask)); at("own words"); };

  /** The teacher does the next thing himself, while the visitor watches. */
  const goOn = async (l: Live, { do: steps }: NonNullable<Scene["then"]>) => { const me = ++job.current; at("own hand"); await play(l, steps); if (me !== job.current) return; l.knock(); seen.current = { is: undefined, since: performance.now() }; press.current = undefined; at(undefined); };

  /** Lets the teacher answer what is on the real screen. */
  function see(l: Live, now: Pixels, seconds: number) {
    if (doingNow.current) return;
    if (kit.sound && art.playhead) hear.follow(art.playhead(now), () => track(bare(shared.current!.stepNow.current)));
    const { stepNow, speaking, touched } = shared.current!, t = performance.now(), p = press.current, was = bare(stepNow.current), s = scenes[was];
    if (seconds < NEARLY && nameNow.current && !kept.current && keep) return save(true);
    if (nameNow.current || was === "gone") return; // the page is theirs now, and nobody judges it
    const is = read(now, known.current ?? {}, was);
    if (seen.current.is !== is) seen.current = { is, since: t };
    const quiet = t - seen.current.since, settled = !!p && !p.told && l.settled(p.at);
    if (p && !p.told && !settled && Math.min(t - p.at, l.late) > 1500) p.slow = true;
    if (p && settled) p.slow = false;
    setBack(p?.slow ? onItsWay(phone) : "");
    const sure = quiet > STEADY && l.shows(seen.current.since) && (!p || p.told || settled);
    if (!sure) return;
    if (p && settled) p.told = true;
    if (is && is !== was && !(s?.done && scenes[is].done)) {
      if (was === "start") count(full(is)); if (scenes[is].done) { count(full(is)); count(kit.id); }
      return go(is);
    }
    if (hear.now.current) { told.current = t; return; } // they are listening
    const rested = t - told.current > REST && !speaking.current.busy();
    if (is && s && beatAt.current < s.say.length - 1 && rested) { beatAt.current++; setSay(w(s.say[beatAt.current])); setLast(beatAt.current === s.say.length - 1); told.current = t; }
    else if (is && s?.then && beatAt.current >= s.say.length - 1 && rested) void goOn(l, s.then);
    else if (!is && s && !s.done && Math.min(quiet, t - touched.current) > LOST) again(PUT_BACK); // they did something that isn't part of the lesson
    else if (is && s?.back && beatAt.current >= s.say.length - 1 && rested && (!s.hear || beatAt.current >= s.say.length || t - told.current > TEMPTED)) again();
  }

  /** In the recording every place shows what the real program did when we pressed there. */
  const hit = useRef(0), inRecording = async (spot: Spot, help?: Way) => {
    if (performance.now() - hit.current < 600) return; // the other half of a double click
    if (kit.sound && !help && scenes[shows]?.hear && within(spot, kit.sound.play)) return hearIt();
    const pen = film.canvas.getContext("2d")!, ways = scenes[shows]?.ways ?? [], way = help ?? wayAt(phone ? ways.filter((x) => !x.only) : ways, spot, () => pen.getImageData(...spot.map(Math.round) as Spot, 1, 1).data);
    if (!way) return scenes[shows]?.done || scenes[shows]?.then || scenes[shows]?.back ? undefined : setSay(w(kit.missed)); // the teacher's own hand goes on by itself
    hit.current = performance.now(); const s = scenes[way.to], is = way.to === "start" ? { image: await createImageBitmap(film.last!) } : await picture(`${kit.id}-${way.to}`).catch(() => undefined);
    if (show.modeNow.current !== "recording") return;
    if (!is) return setSay(w(UNLOADED));
    pen.drawImage(is.image, 0, 0); show.setAnswered(true); setShows(way.to); const first = !met.current.has(way.to); go(way.to, met.current.size < 2 && first ? `${w(s.say[0])} ${FILMED}` : undefined); if (first) met.current.add("start");
    if (s.say.length > 1 && first) { await wait(4500); while (show.speaking.current.busy()) await wait(200); if (show.modeNow.current === "recording" && bare(show.stepNow.current) === way.to && seen.current.is === undefined) { setSay(w(s.say.at(-1)!)); setLast(true); } }
    if (s.then) { await wait(3500); while (show.speaking.current.busy() || hear.now.current) await wait(200); if (show.modeNow.current !== "recording" || bare(show.stepNow.current) !== way.to) return; hit.current = 0; return void inRecording([0, 0], { to: s.then.to, do: s.then.do, on: { x: 0, y: 0, w: 0, h: 0 } }); }
    if (s.back) { await wait(s.hear ? TEMPTED : 4500); while (show.speaking.current.busy() || hear.now.current) await wait(200); if (show.modeNow.current === "recording" && bare(show.stepNow.current) === way.to) { pen.drawImage(await createImageBitmap(film.last!), 0, 0); setShows("start"); go("start"); } }
  };
  /** For visitors without a mouse or a finger: the page does it for them. */
  const help = async (way: Way) => {
    if (mode === "recording") return void inRecording([0, 0], way);
    const l = live(); if (!l) return; show.touched.current = performance.now();
    await play(l, way.do as Step[]); press.current = { at: show.touched.current = performance.now(), dragged: way.do.some(([what]) => what === "drag"), spot: [0, 0] }; l.knock();
  };

  const answers = inside || mode === "recording", here = mode === "recording" ? scenes[shows] : scene, sounds = answers && !doing && kit.sound ? here?.hear : undefined, first = here?.ways?.[0], snag: Snag | undefined = doing || show.back || !scene.tip ? undefined : mode === "recording" ? (show.ready ? undefined : (step as Snag)) : inside && step !== full("gone") ? (step as Snag) : undefined;
  const talk = useTalk(show, {
    words: hear.words ?? ((doing === "own words" || doing === "own file") && inside ? card : undefined), snag, tip: (at) => w(sceneOf(at).tip ?? ""), ring: (at) => { const way = sceneOf(at).ways?.[0]; return way && !way.plain ? round(way.on) : undefined; },
    skipped: kit.skipped, nobody: kit.say["leader, no computer"], notes: kit.notes ?? {}, lines: Object.fromEntries(Object.entries(kit.line).map(([at, line]) => [scenes[at] ? full(at) : at, full(line)])), book: kit.program === "GIMP" ? "GIMP’s manual" : kit.program === "Audacity" ? "Audacity’s manual" : "LibreOffice’s help",
  });
  const { hint, voice } = talk, { clicks, sea, scene: beat, mate, manual } = show, done = !!scene.done, next = after(kit.id), people = clicks?.counts?.[kit.id] ?? 0, counts = clicks?.counts ?? {}, firsts = scenes.start.ways!.map((x) => x.to).filter((x, i, all) => all.indexOf(x) === i), all = firsts.reduce((n, x) => n + (counts[full(x)] ?? 0), 0), right = counts[full(firsts[0])] ?? 0;
  const ring = answers && !doing && !hint && !show.back && !sea && last && first && !first.plain ? round(first.on) : undefined, tiny = phone && innerHeight < 345;
  return (
    <Frame show={show} talk={talk} title={kit.title} kind={`kit ${kit.id}${talk.words.length > LONG ? " long" : ""}`} lends={!doing} recording={(spot) => void inRecording(spot)} ring={kit.ring && <Ring at={round(kit.ring.at)} />} on={<>{ring && !hear.on && <Ring key={`${ring.x} ${ring.y} ${step}`} at={ring} />}{hear.on === "page" && <Needle track={kit.watch[0]} at={hear.needle} />}</>} next={next}
      buttons={doing === "own words" && inside ? <><button form="own" disabled={!ready}>{own!.put}</button><button className="quiet" onClick={() => at(undefined)}>Back</button></>
        : doing === "own file" && inside && file ? <><Keep file={file} words={keep!.get} /><button className="quiet" onClick={() => at(undefined)}>Back to {kit.program}</button>{!tiny && <button className="quiet" onClick={invite}>{own!.more}</button>}<button className="quiet" onClick={show.wrap}>Finish</button></>
        : doing && inside ? null : <>
          <Watching show={show} />
          <Ready show={show} />
          {/* a small phone has no room for both, and Play is still there on the screen */}
          {sounds && !sea && !(tiny && name) && !(phone && heard && sounds.before && !hear.on) && <button className={(here?.done || here?.back) && !heard && !hear.on ? "" : "quiet"} onClick={() => hearIt()}>{hear.on ? "Stop" : sounds.button}</button>}
          {sounds?.before && !hear.on && !sea && (!phone || heard) && <button className="quiet" onClick={() => hearIt(true)}>{sounds.before}</button>}
          {inside && name && keep && !sea && <button className={sounds && !heard && !tiny ? "quiet" : ""} onClick={() => save()}>{keep.button}</button>}
          {inside && done && own && !sea && <button className={name || (sounds && !heard) ? "quiet" : ""} onClick={invite}>{name ? own.more : own.button}</button>}
          <Stuck talk={talk} />
          {answers && first?.help && !doing && <button className={`quiet${hint ? "" : " helper"}`} onClick={() => void help(first)}>{first.help}</button>}
          <Friend show={show} talk={talk} end={done && !tiny} />
          {(inside && done && !phone) || (over && !(tiny && file)) ? <button className="quiet" onClick={() => show.setSea(!sea)}>{!sea ? "See the shelf" : inside ? "Back to your computer" : "See the credits"}</button> : null}
          {((inside && done) || (mode === "recording" && show.answered)) && <button className="quiet" onClick={show.wrap}>Finish</button>}
          {over && file && keep && <Keep file={file} words={keep.get} />}
          {over && <a className={`button${file ? " quiet" : ""}`} href={next.href}>{tiny ? "Next lesson" : `Next: ${next.name}`}</a>}
          <Again show={show} talk={talk} lost={step === full("gone")} done={done} />
        </>}>
      {beat.name === "card" && mode === "film" && <div className="card photo title"><art.Title /></div>}
      {sea && mode !== "film" && <div className="card shelf-card"><Shelf counts={clicks} here={kit.id} /></div>}
      {over && !sea && <Credits visit={show.visit.current} spoken={voice.spoken()} friend={mate.met()} first={kit.credits} last={[
        manual?.lines.some((l) => l.step.startsWith(`${kit.id}:`)) && ["To do this at home", <a href={`/about#${kit.id}`} target="_blank">The steps, one by one</a>, `with the program’s own manual, as Firecrawl read it on ${new Date(manual.readAt).toLocaleDateString("en", { day: "numeric", month: "long" })}`],
        ...kit.home.others.map(([program, how]): [string, string, string] => [`In ${program}`, "The same thing", how]),
        all > 4 && ["First click", `${Math.round((100 * right) / all)}% hit the kind button`, `of ${all.toLocaleString("en")} people so far`],
        people > 0 && ["Everybody who did this", people.toLocaleString("en"), people === 1 ? "person, and that is you" : "people so far"],
      ]} />}
      {doing === "own words" && inside && <Own put={put} last={name} own={own!} ready={setReady} />}
    </Frame>
  );
}
