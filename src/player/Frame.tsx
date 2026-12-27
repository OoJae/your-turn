// How every lesson looks: the header, the picture with everything that lies on it, the teacher's words, and the buttons.
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { Here, Invite, Mate } from "../friend/Cards";
import { NOBODY } from "../friend/words";
import type { Spot } from "../../lessons/old-photo";
import { SHELF } from "../../lessons/shelf";
import { recorded } from "../voice/voice";
import { phone, price } from "./excuses";
import { LEADER, SKIP, spotIn, type Show } from "./useShow";
import type { Talk } from "./useTalk";

/** A ring drawn by hand: a little more than once around, and the end misses the beginning. */
export type Round = { x: number; y: number; rx: number; ry: number };
export const Ring = ({ at: { x, y, rx, ry }, children }: { at: Round; children?: ReactNode }) => (
  <svg className="ring" viewBox="0 0 1280 720" aria-hidden="true"><path pathLength="1" d={Array.from({ length: 41 }, (_, i) => { const a = -2.2 + (i / 40) * 6.9, k = 1 + 0.07 * (i / 40); return `${i ? "L" : "M"}${(x + Math.cos(a) * rx * k).toFixed(1)} ${(y + Math.sin(a) * ry * k).toFixed(1)}`; }).join("")} />{children}</svg>
);
const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
const CAPS: Record<string, string> = { ctrl: "Ctrl", shift: "Shift" };

type Both<S extends string> = { show: Show<S>; talk: Talk };
/** `kind`: another word for the page's look. `ring`: the film's own. `on`: something else on the computer's screen. `next`: the other lesson. At the end there is a button for it. `leader`: a picture to load during the countdown. `lends`: a friend may get the mouse now. `recording` hears of clicks while there is no computer. */
export function Frame<S extends string>({ show, talk, title, kind = "", ring, on, leader, children, small, lends, recording, next, buttons }: Both<S> & { title: string; kind?: string; ring?: ReactNode; on?: ReactNode; leader?: ReactNode; next: { href: string; name: string }; children?: ReactNode; small?: ReactNode; lends: boolean; recording(spot: Spot): void; buttons: ReactNode }) {
  const { mode, inside, over, turn, turns, left, busy, place, news, scene, keys, mate, time } = show, { words, hint, voice, line, note } = talk;
  const count = scene.name === "leader" ? Math.min(LEADER, Math.max(1, LEADER - Math.floor(time.current - scene.from))) : 0, lend = lends && inside && !!mate.friend && !show.sea, callIt = mate.name === NOBODY ? "your friend" : mate.name;
  return (
    <main className={`player ${mode}${kind && ` ${kind}`}${recorded ? " voiced" : ""}`}>
      <header>
        <h1>Your Turn</h1>
        <p className="lesson">{title}</p>
        <p className="line">{inside && turn
          ? <><b>{turn.pretend ? "Pretend" : "Real"} computer <span className="long">{turn.number}</span></b> <span className={left < 20 ? "soon" : ""}><span className="long">yours for </span>{clock(left)}</span></>
          : mode === "recording" ? <b>Recording{busy ? `. ${place ? `Number ${place} in line` : "You’re in line"}` : ""}</b> : <span className="long">{turns === 0 && (!turn || turn.state === "over") ? "You’ve had your turns for today." : news?.left}</span>}</p>
        {recorded && <button className={`sound ${voice.on ? "" : "quiet"}`} onClick={voice.toggle} aria-label={voice.on ? "AI voice on. Switch it off" : "Sound: hear the teacher, an AI voice"}><Speaker on={voice.on} />{voice.on ? <span>AI<span className="long"> voice</span></span> : <span className="long">Sound</span>}</button>}
      </header>
      <div className="stand"><div className="gate">
        <div className="screen" ref={show.screen} onClick={mode === "recording" ? (e: MouseEvent) => recording(spotIn(show.film.canvas, e)) : undefined}>
          <div className="live" ref={show.liveHost} inert={!inside || !lends} />
          {mode === "film" && show.ringed && ring}
          {hint?.ring && <Ring at={hint.ring} />}
          {on}
          <div className="hand" ref={show.hand} aria-hidden="true"><Hand /></div>
          {mate.friend && <>{mate.spot && <Here key={mate.spot.n} spot={mate.spot} />}<Mate hand={mate.hand} name={mate.name} /></>}
        </div>
        {scene.name === "leader" && mode === "film" && <div className="card leader" aria-hidden="true">{leader}<i /><b key={count}>{count}</b></div>}
        {mode === "film" && keys && <div className="keys" aria-hidden="true">{keys.split("+").map((k) => <kbd key={k}>{CAPS[k] ?? k.toUpperCase()}</kbd>)}</div>}
        {note && <p className="aside">{note}</p>}
        {(inside || mode === "dropped") && mate.link && <p className={`with${mate.friend ? "" : " waits"}`} aria-live="polite">{!mate.friend ? "Waiting for your friend" : mate.says ? `${mate.name}: “${mate.says}”` : mate.friend.lent ? `${mate.name} has the mouse` : `${mate.name} is here`}</p>}
        {inside && mate.card && mate.link && <Invite link={mate.link} phone={phone} copied={mate.copied} />}
        {children}
      </div></div>
      <div className={words.length > 80 ? "say wordy" : "say"} aria-live="polite"><p key={words}>{voice.at === undefined ? words : words.split(" ").map((w, i) => <span key={i} className={i > voice.at! ? "later" : undefined}>{w} </span>)}{small}</p>{line}</div>
      <nav>{inside && mate.card ? <><button onClick={mate.copy}>Copy the link</button><button className="quiet" onClick={mate.close}>Back to my computer</button></> : <>
        {hint?.before !== undefined && !(phone && lend) && <p className="noted">{hint.before ? `Noted. ${hint.before} other${hint.before === 1 ? " was" : "s were"} stuck here too.` : "Noted, so that we can make it clearer."}</p>}
        {buttons}
        {lend && <button className={mate.friend!.lent ? "" : "quiet"} onClick={() => { show.touched.current = performance.now(); mate.lend(!mate.friend!.lent); }}>{mate.friend!.lent ? "Take the mouse back" : `Let ${callIt} click`}</button>}</>}
      </nav>
      {(mode === "film" || over) && <p className="tally"><span>{news && `${news.people} ${turns === 0 ? "" : news.left}`}</span> {!over && <a href={next.href}>Next lesson: {next.name}</a>} <a href="/lessons">All {SHELF.length}<span className="long"> lessons</span></a> <a href="/about.html" target="_blank">About this page</a></p>}
      <div className="reel" aria-hidden="true"><div ref={show.bar} style={{ transform: "scaleX(0)" } as CSSProperties} /></div>
    </main>
  );
}

// The buttons that lessons have in common. Each lesson puts them where they belong.
type One<S extends string> = { show: Show<S> };
export const Watching = <S extends string>({ show: { mode, playing, setPlaying, last, skip } }: One<S>) => (mode !== "film" ? null
  : <><button onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>{!last && <button className="quiet" onClick={skip}>Skip to my turn</button>}</>);
export const Ready = <S extends string>({ show: { mode, ready, begin } }: One<S>) => (mode === "recording" && ready ? <button onClick={begin}>Your computer is ready. Use it</button> : null);
export const Stuck = ({ talk: { snag, unsure, hint, unstick } }: { talk: Talk }) => (snag && unsure && !hint ? <button className="quiet" onClick={unstick}>I’m stuck</button> : null);
/** `end`: the visitor is through with the lesson, so nobody has to help any more. */
export function Friend<S extends string>({ show: { inside, mate, sea, back, doing }, talk: { unsure, hint }, end }: Both<S> & { end: boolean }) {
  return <>{inside && mate.can && !mate.friend && !doing && !sea && !back && (unsure || !!hint || end) && <button className="quiet" onClick={mate.ask}>{mate.link ? (phone ? "Ask again" : "Show the link again") : end ? "Invite a friend" : "Ask a friend"}</button>}
    {inside && mate.shut && <p className="noted">{mate.shut}</p>}</>;
}
export const Wall = <S extends string>({ show: { inside, over, mine, sea, setSea }, end, what }: One<S> & { end: boolean; what: string }) => ((inside && mine.length > 0 && (end || sea)) || over
  ? <button className="quiet" onClick={() => setSea(!sea)}>{!sea ? what : inside ? "Back to your computer" : "See the credits"}</button> : null);
/** `lost`: the computer can't be used any more. `done`: whoever has done the lesson isn't offered to start it again. */
export function Again<S extends string>({ show: { mode, inside, over, turn, turns, inLine, dry, length, go }, talk: { stuck }, lost, done }: Both<S> & { lost: boolean; done: boolean }) {
  const again = over || (mode === "recording" && (turn?.state === "over" || (stuck && !inLine))) || (inside && !done && (lost || stuck));
  return again ? <button className={lost && inside ? "" : "quiet"} onClick={() => go(length - SKIP)}>{over ? "Go again" : "Start again"}{price(dry ? 0 : turns, inside)}</button> : null;
}

const Speaker = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9z" /><path className="waves" d={on ? "M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" : "M16 9.5l5 5M21 9.5l-5 5"} /></svg>;
const Hand = () => (
  <svg viewBox="0 0 64 84"><path d="M22 6c4 0 7 3 7 7v23l3-1c3-1 6 0 7 3 3-2 7-1 8 2 4-1 8 1 8 6v14c0 9-6 15-15 15H29c-5 0-9-2-12-6L5 52c-2-3-1-7 2-8 3-2 6-1 8 1l1 1V13c0-4 2-7 6-7z" /><path className="cuff" d="M20 74h32v9H20z" /></svg>
);
