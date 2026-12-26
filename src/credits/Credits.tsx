// The end of the film: who and what really worked on this visit, each with its own numbers. What didn't run isn't named.
import { useEffect, useRef, type ReactNode } from "react";

const n = (x: number) => x.toLocaleString("en"), time = (x: number) => { const s = Math.round(x); return s < 60 ? `${s} second${s === 1 ? "" : "s"}` : `${Math.floor(s / 60)} min ${s % 60} s`; };
/** `number`: the visitor's computer, if one came. `took`: ms until it was up. `seconds`: how long it was theirs. `news`: updates from Convex. `bytes`: of its screen. `photo`: they brought back one of their own. `spoken`: how many sentences they heard. `manual`: when GIMP's manual was read. `noted`: they said that they were stuck, and Sentry heard of it. `friend`: who came to help. */
export type Visit = { number?: number; took?: number; seconds: number; pretend?: boolean; news: number; bytes: number; photo: boolean; spoken: number; manual?: number; noted?: boolean; friend?: string };

const SPEED = 62; // dots a second
/** Rolls up to the end, and stops there. Whoever touches it can scroll by hand from then on. */
function useRoll() {
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    const c = card.current!, end = () => c.scrollHeight - c.clientHeight;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { c.scrollTop = c.clientHeight; return; }
    let id = 0; const from = performance.now(), step = (now: number) => { const at = ((now - from) / 1000) * SPEED; c.scrollTop = at; if (at < end()) id = requestAnimationFrame(step); }, stop = () => cancelAnimationFrame(id), hands = ["wheel", "pointerdown", "keydown"] as const;
    id = requestAnimationFrame(step); for (const h of hands) c.addEventListener(h, stop, { passive: true });
    return () => { stop(); for (const h of hands) c.removeEventListener(h, stop); };
  }, []);
  return card;
}

export function Credits({ visit: { number, took, seconds, pretend, news, bytes, photo, spoken, manual, noted, friend }, clicks }: { visit: Visit; clicks: number }) {
  const card = useRoll();
  const rows: [job: string, name: ReactNode, more: string][] = [
    ["Photograph", "Mike Lien", "June 1973. US National Archives"],
    ["Program", "GIMP 3.2.8", number ? "free, and the real one" : "free, and here in a recording"],
  ];
  if (number) rows.push([pretend ? "Pretend computer" : "Your computer", pretend ? "This Mac" : "Daytona", `number ${n(number)}, ${took ? `up in ${(took / 1000).toFixed(1)} seconds, ` : ""}yours for ${time(seconds)}, then wiped`]);
  rows.push([number ? "Handed out and timed by" : "Line and numbers", "Convex", `${n(news)} live update${news === 1 ? "" : "s"} on this visit`]);
  if (number) rows.push(["Live picture", "noVNC, TigerVNC", `${(bytes / 1e6).toFixed(1)} MB came down your line`]);
  if (spoken) rows.push(["The teacher’s voice", "AssemblyAI", `an AI voice, ${n(spoken)} sentence${spoken === 1 ? "" : "s"}`]);
  if (friend) rows.push(["The helping hand", friend, "on the same computer as you, through Convex"]);
  if (noted) rows.push(["Where you were stuck", "Sentry", "noted without your name, so that we can make it clearer"]);
  if (manual) rows.push(["To do this at home", <a href="/about#own" target="_blank">The steps, one by one</a>, `with GIMP’s own manual, as Firecrawl read it on ${new Date(manual).toLocaleDateString("en", { day: "numeric", month: "long" })}`]);
  if (photo) rows.push(["The other photograph", "Yours", "wiped here, yours to keep"]);
  if (clicks) rows.push(["The sea", `${n(clicks)} click${clicks === 1 ? "" : "s"}`, "by everyone who was here"]);
  return (
    <section className="card credits" aria-label="Credits" ref={card} tabIndex={0}><div>
      <dl>{rows.map(([job, name, more]) => <div key={job}><dt>{job}</dt><dd><b>{name}</b> <small>{more}</small></dd></div>)}</dl>
      <h2>The End</h2>
    </div></section>
  );
}
