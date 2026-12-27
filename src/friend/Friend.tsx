// The page of somebody who came through a link: a friend's computer, live, and a hand to point with.
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { LOOK as LIST } from "../../lessons/guest-list";
import { LOOK as PHOTO } from "../../lessons/old-photo";
import { LOOK as POSTER } from "../../lessons/poster";
import { KITS } from "../../lessons/shelf";
import { stepOf } from "../../lessons/kit";
import { Live } from "../live/live";
import { wave } from "../live/desk";
import { phone } from "../player/excuses";
import { Here, Mate } from "./Cards";
import { type Hand, type Room, visit } from "./together";
import { LENT, LOOKING, OVER, TAKEN, task } from "./words";

const BEAT = 10_000, KNOCK = 6000, NEAR = 90; // ms between two signs of life, and between two questions whether the line still lives. How near the edge a place must be before a phone moves there, in dots
const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
const LOOK: Record<string, number> = { ...POSTER, ...LIST, ...PHOTO, ...Object.fromEntries(KITS.flatMap((k) => Object.entries(k.scenes).map(([s, { look }]) => [stepOf(k.id, s), look ?? 0]))) }; // each lesson has steps of its own
/** The same name for this tab after a reload, so that nobody finds their own place taken. */
const ME = (() => { try { return (sessionStorage.friend ??= crypto.randomUUID()) as string; } catch { return crypto.randomUUID(); } })();

export function Friend({ code }: { code: string }) {
  const [theirs] = useState(() => visit(code, ME)), ahead = useRef(0); // `ahead`: their clock may be minutes off ours
  const [room, setRoom] = useState<Room>(), [taken, setTaken] = useState(false), [sees, setSees] = useState(false), [now, setNow] = useState(Date.now());
  const [name, setName] = useState(""), [draft, setDraft] = useState(""), [said, setSaid] = useState(""), [spot, setSpot] = useState<Hand & { n: number }>();
  const screen = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), hand = useRef<HTMLDivElement>(null), sender = useRef<ReturnType<typeof theirs.hand>>(undefined), down = useRef(false);
  const inside = room?.inside ? room : undefined, address = inside?.address, over = room === null;

  useEffect(() => {
    let bye: string | undefined, here = true;
    const come = () => void theirs.come().then((r) => { if (!r) return; if (!here) { if (r.bye) wave({ bye: r.bye }); return; } bye = r.bye ?? bye; ahead.current = r.now - Date.now(); setTaken(r.taken); }), leave = () => { if (bye) wave({ bye }); };
    come(); const stop = theirs.look(setRoom), id = setInterval(come, BEAT), back = (e: PageTransitionEvent) => { if (e.persisted) come(); };
    addEventListener("pagehide", leave); addEventListener("pageshow", back);
    return () => { here = false; stop(); clearInterval(id); leave(); removeEventListener("pagehide", leave); removeEventListener("pageshow", back); };
  }, [theirs]);
  useEffect(() => {
    if (!address) return;
    const live = new Live(host.current!); let here = true;
    const open = () => void live.watch(address).then((there) => { if (!here) return; setSees(there); if (!there) setTimeout(() => { if (here) open(); }, 1000); });
    live.onend = () => { setSees(false); open(); }; open();
    const id = setInterval(() => { if (live.dead) live.hangUp(); else live.knock(); }, KNOCK);
    return () => { here = false; clearInterval(id); live.close(); setSees(false); };
  }, [address]);
  useEffect(() => { if (!inside) return; const s = sender.current = theirs.hand(); return () => { void s.flush(); s.dispose(); sender.current = undefined; }; }, [theirs, !!inside]);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);
  useEffect(() => { if (!spot) return; const id = setTimeout(() => setSpot(undefined), 1200); return () => clearTimeout(id); }, [spot]);

  /** A phone shows a piece of the picture, and it is the one that matters at this step. */
  const shown = useRef(LOOK.click), sight = () => Math.min(1280, (1280 * screen.current!.parentElement!.clientWidth) / screen.current!.clientWidth);
  const look = (x: number) => { shown.current = Math.max(0, Math.min(1280 - sight(), x)); screen.current!.style.setProperty("--look", String(shown.current)); };
  const step = inside?.step ?? ""; useEffect(() => { look(LOOK[step === "drag" ? "ok" : step.startsWith("own") ? "click" : step] ?? LOOK.click); }, [step]);

  const point = (k: Hand["k"]) => (e: PointerEvent) => {
    if (!inside || !sees) return;
    if (k === 1) { e.currentTarget.setPointerCapture(e.pointerId); down.current = true; } else if (k === 2) { if (!down.current) return; down.current = false; }
    const r = screen.current!.getBoundingClientRect(), x = Math.round(Math.max(0, Math.min(1279, ((e.clientX - r.left) / r.width) * 1280))), y = Math.round(Math.max(0, Math.min(719, ((e.clientY - r.top) / r.height) * 720)));
    const s = hand.current!.style; s.left = `${x / 12.8}%`; s.top = `${y / 7.2}%`; s.opacity = "1";
    sender.current?.push({ x, y, k }, { keep: k > 0 });
    if (k === 1) setSpot((s) => ({ x, y, k, n: (s?.n ?? 0) + 1 }));
    if (k === 2 && (x < shown.current + NEAR || x > shown.current + sight() - NEAR)) look(x - sight() / 2);
  };
  const tell = (e: FormEvent) => {
    e.preventDefault(); const words = draft.trim(); if (!words) return;
    if (!name) { setName(words); theirs.say(words, ""); } else { setSaid(words); theirs.say(name, words); }
    setDraft("");
  };
  const words = over ? OVER : taken ? TAKEN : !inside || !sees ? LOOKING : inside.lent ? LENT : task(step, phone);
  return (
    <main className={`player friend ${sees ? "live" : over || taken ? "over" : "waiting"}`}>
      <header><h1>Your Turn</h1><p className="lesson">A friend’s computer</p>
        <p className="line">{sees && inside && <><b>{inside.pretend ? "Pretend" : "Real"} computer <span className="long">{inside.number}</span></b> <span><span className="long">theirs for </span>{clock(((inside.endsAt ?? 0) - ahead.current - now) / 1000)}</span></>}</p></header>
      <div className="stand"><div className="gate">
        <div className="screen" ref={screen} onPointerMove={point(0)} onPointerDown={point(1)} onPointerUp={point(2)} onPointerCancel={point(2)}>
          <div className="live" ref={host} inert />
          {spot && <Here key={spot.n} spot={spot} />}
          <Mate hand={hand} name={name || "You"} />
        </div>
        {!sees && <img className="card photo" src="/film/photo.jpg" alt="A sailing boat in 1973. The whole photo has faded to pink." />}
      </div></div>
      <div className="say" aria-live="polite"><p key={words}>{words}</p></div>
      <nav>{over || taken ? <a className="button" href="/">Get a computer of my own</a> : sees && <form onSubmit={tell}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={name ? 80 : 16} placeholder={said ? `You said: ${said}` : name ? "Say something to them" : "Your name, if you like"} aria-label={name ? "Say something to them" : "Your name"} enterKeyHint="send" autoComplete="off" />
        <button className="quiet">{name ? "Say it" : "That’s me"}</button>
      </form>}</nav>
      <p className="tally"><span /> <a href="/about.html#friend" target="_blank">About this page</a></p>
    </main>
  );
}
