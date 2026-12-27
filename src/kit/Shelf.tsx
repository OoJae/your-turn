// The shelf: a film can for every lesson, and how many people have done it.
import { SHELF, type Listed } from "../../lessons/shelf";
import type { Clicks } from "../live/desk";

const n = (x: number) => x.toLocaleString("en"), LIDS = ["#d4501a", "#e79a2d", "#3f8a63", "#5b7d94", "#8e2f14", "#c98a1b"];
/** What is known about a lesson's visitors. The first counts clicks, the second whoever pressed one of its two buttons. All others count whoever got to the end. */
export function known({ id }: Listed, c?: Clicks | null) {
  if (!c) return "";
  const { white, together = 0, apart = 0, poster = 0 } = c.totals, done = id === "poster" ? poster : c.counts?.[id] ?? 0;
  return id === "photo" ? (white ? `, ${n(white)} good click${white === 1 ? "" : "s"}` : "") : id === "list" ? (together + apart ? `, tried by ${n(together + apart)}` : "") : done ? `, done by ${n(done)}` : "";
}
export function Shelf({ counts, here }: { counts?: Clicks | null; here?: string }) {
  return (
    <ol className="shelf">{SHELF.map((l, i) => <li key={l.id}><a href={`/${l.page}`} aria-current={l.id === here ? "page" : undefined}>
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill={LIDS[i % LIDS.length]} /><circle cx="60" cy="60" r="47" fill="none" stroke="#2e1a10" strokeOpacity=".28" strokeWidth="3" /><circle cx="60" cy="60" r="33" fill="#fff6df" /><text x="60" y="73" textAnchor="middle" fontFamily="Caprasimo" fontSize="38" fill="#2e1a10">{i + 1}</text></svg>
        <b>{l.title}</b><small>{l.program}{known(l, counts)}{l.id === here ? ". You are here" : ""}</small>
      </a></li>)}</ol>
  );
}
