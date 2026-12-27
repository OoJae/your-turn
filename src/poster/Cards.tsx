// What lies on the picture in the lesson with the sail: the finished poster, the visitor's own word, their own poster, and everyone's fleet.
import { useEffect, useState, type FormEvent } from "react";
import type { Clicks, Mark } from "../live/desk";
import { phone } from "../player/excuses";
import { clean } from "./coach";

const n = (x: number) => x.toLocaleString("en");
export function Word({ write, last }: { write: (word: string) => void; last: string }) {
  const [word, setWord] = useState(last), send = (e: FormEvent) => { e.preventDefault(); if (word.trim()) write(word.trim()); };
  return (
    <form id="word" className="card pick" onSubmit={send} aria-label="A word of your own">
      <div className="slide word"><label><span>Behind the sail</span><input value={word} onChange={(e) => setWord(clean(e.target.value))} placeholder="Your word" autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="done" /></label></div>
      <p>It goes straight to your cloud computer, and is wiped with it.</p>
    </form>
  );
}

/** The visitor's poster, as GIMP saved it. It lives only in this page. */
export type Made = { url: string; file: File };
export const made = (jpeg: Uint8Array<ArrayBuffer>): Made => { const file = new File([jpeg], "my-poster.jpg", { type: "image/jpeg" }); return { file, url: URL.createObjectURL(file) }; };
export const Mine = ({ poster }: { poster: Made }) => <figure className="card mine-poster"><img src={poster.url} alt="Your poster: the sailing boat, with your word behind its sail" /></figure>;
/** A phone offers its own way to keep it, because its owner looks for pictures among the photos, not among the files. */
export function Keep({ poster: { url, file }, quiet = "" }: { poster: Made; quiet?: "quiet" | "" }) {
  if (phone && navigator.canShare?.({ files: [file] })) return <button className={quiet} onClick={() => void navigator.share({ files: [file] }).catch(() => {})}>Keep my poster</button>;
  return <a className={`button ${quiet}`} href={url} download={file.name}>Download my poster</a>;
}
export const useForget = (poster?: Made) => useEffect(() => () => { if (poster) URL.revokeObjectURL(poster.url); }, [poster]);

const HORIZON = 250;
/** Somewhere on the water, for one more boat. Not at the sides, because a phone cuts them off. */
export const berth = () => ({ x: Math.round(230 + Math.random() * 820), y: Math.round(HORIZON + 40 + Math.random() ** 0.8 * 400) });
function Boat({ x, y, yours }: { x: number; y: number; yours?: boolean }) {
  const far = (y - HORIZON) / (720 - HORIZON), size = 0.34 + far * 0.95, lean = ((x * 7 + y * 13) % 9) - 1; // whoever is close to the horizon is small, and no two lean alike
  return <g transform={`translate(${x} ${y}) scale(${(size * (yours ? 1.35 : 1)).toFixed(2)})`}><g className={yours ? "boat yours" : "boat"}><g transform={`rotate(${lean})`}><path className="cloth" d="M3 -8V-86C22 -62 32 -34 34 -8Z" /><path className="cloth jib" d="M-3 -8V-76C-16 -52 -26 -28 -30 -8Z" /><path className="hull" d="M-38 -3H42L30 14H-26Z" /></g></g></g>;
}
/** Everyone who has put something behind a sail is one more boat on this sea. */
export function Fleet({ clicks, mine }: { clicks?: Clicks | null; mine: Mark[] }) {
  const boats = (clicks?.boats ?? []).map((b) => ({ x: b % 1280, y: Math.floor(b / 1280) })).filter((b) => !mine.some((m) => m.x === b.x && m.y === b.y)).sort((a, b) => a.y - b.y), all = Math.max(clicks?.totals.poster ?? 0, boats.length + mine.length);
  return (
    <figure className="card sea fleet">
      <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A sea with one small boat for everyone who has finished this lesson">
        <rect width="1280" height="720" fill="#f3e3b4" /><circle cx="905" cy={HORIZON - 4} r="118" fill="#e79a2d" />
        {["#6d8ea3", "#547a92", "#3f6882", "#2f566f", "#23465d"].map((c, i) => { const y = HORIZON + [0, 34, 96, 190, 316][i], wave = [0, 7, 12, 18, 26][i], long = [160, 160, 213.4, 320, 426.7][i]; return <path key={c} fill={c} d={`M0 ${y}${Array.from({ length: Math.ceil(1280 / long) }, () => `q${long / 4} ${-wave} ${long / 2} 0t${long / 2} 0`).join("")}V720H0Z`} />; })}
        {boats.map((b) => <Boat key={`${b.x} ${b.y}`} {...b} />)}
        {mine.map((m) => <Boat key="mine" x={m.x} y={m.y} yours />)}
      </svg>
      <figcaption><b>Everyone’s fleet</b>{clicks === undefined ? "Counting…" : !all ? "Nobody has sailed yet." : all === mine.length ? "You’re the first. Everyone after you sails here too." : `${all === 1 ? "One boat" : `${n(all)} boats`} so far, one for everyone who got a word behind the sail.${mine.length ? " Yours has the orange sails." : ""}`}</figcaption>
    </figure>
  );
}
