// What lies on the picture in the lesson with the guest list: the party, the visitor's own name, and which button everyone pressed first.
import { useState, type FormEvent } from "react";
import { GUESTS } from "../../lessons/guest-list";
import type { Clicks, Mark } from "../live/desk";

const n = (x: number) => x.toLocaleString("en");
/** Around the table: Zoe in the middle, where a phone sees her too. Nobody sits close to the edge, because the picture grows slowly. */
const SEATS = (() => { const rest = GUESTS.filter((g) => g !== "Zoe"), above = [...rest.slice(0, 2), "Zoe", ...rest.slice(2, 4)], x = (i: number) => 280 + i * 180;
  return [...above.map((name, i) => ({ name, x: x(i), y: 188 })), ...rest.slice(4, 9).map((name, i) => ({ name, x: x(i), y: 560 })), { name: rest[9], x: 138, y: 374 }, { name: rest[10], x: 1142, y: 374 }]; })();
/** The table from above, with twelve plates and a walnut cake. */
export const Party = () => (
  <svg className="card photo party" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A table for twelve, with a walnut cake. The card on Zoe’s plate says: no nuts.">
    <rect width="1280" height="720" fill="#e79a2d" /><rect x="196" y="250" width="888" height="250" rx="60" fill="#8e2f14" /><rect x="196" y="345" width="888" height="60" fill="#d4501a" />
    <g transform="translate(640 374)"><circle r="104" fill="#f5e9cb" /><circle r="82" fill="#a8683a" /><circle r="66" fill="#c98a53" />{Array.from({ length: 8 }, (_, i) => <ellipse key={i} rx="13" ry="9" fill="#6d3d1c" transform={`rotate(${i * 45}) translate(0 -48)`} />)}<ellipse rx="13" ry="9" fill="#6d3d1c" /></g>
    {SEATS.map(({ name, x, y }) => <g key={name} transform={`translate(${x} ${y})`} className={name === "Zoe" ? "zoe" : undefined}><circle r="76" fill="#fff8e6" /><circle r="56" fill="none" stroke="#e8d9b4" strokeWidth="4" /><text y="9">{name === "Grandma Rose" ? "Rose" : name}</text></g>)}
    <g transform="translate(640 74) rotate(-5)"><rect x="-104" y="-30" width="208" height="60" rx="8" fill="#c9211e" /><text y="12" className="nuts">NO NUTS!</text></g>
  </svg>
);

const LONG = 16; // letters
/** Only what a name can have in it. The list is a real one, and "=" would begin a formula there. */
export const clean = (text: string) => text.normalize("NFC").replace(/[^\p{L}\p{M} .’'-]/gu, "").replace(/^[^\p{L}]+/u, "").slice(0, LONG);
export function Name({ write }: { write: (name: string, food: string) => void }) {
  const [name, setName] = useState(""), [food, setFood] = useState("");
  const send = (e: FormEvent) => { e.preventDefault(); if (name.trim()) write(name.trim(), food.trim()); };
  const field = (label: string, value: string, set: (s: string) => void, hint: string, first = false) => <label>{label}<input value={value} onChange={(e) => set(clean(e.target.value))} placeholder={hint} autoFocus={first} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint={first ? "next" : "done"} /></label>;
  return (
    <form id="row14" className="card pick" onSubmit={send} aria-label="Your own row on the list">
      <div className="slide row14">{field("Name", name, setName, "Real or made up", true)}{field("Can’t eat", food, setFood, "Empty is fine")}</div>
      <p>It goes straight to your cloud computer, and is wiped with it.</p>
    </form>
  );
}

/** Which button people pressed when they saw the question for the first time. */
export function Poll({ clicks, mine }: { clicks?: Clicks | null; mine: Mark[] }) {
  const { together = 0, apart = 0 } = clicks?.totals ?? {}, all = together + apart, yours = mine[0]?.colour;
  const bar = (is: "together" | "apart", button: string, did: string, count: number) => <div className={`${is}${yours === is ? " yours" : ""}`}><dt>{button}{yours === is && <em>you</em>}</dt><dd><i style={{ width: `${all ? (100 * count) / all : 0}%` }} /><b>{all ? `${Math.round((100 * count) / all)}%` : "–"}</b></dd><small>{did}</small></div>;
  return (
    <figure className="card poll">
      <h2>Everyone’s first try</h2>
      <dl>{bar("together", "Extend selection", "Every guest kept their own row.", together)}{bar("apart", "Current selection", "Hana got the nut allergy.", apart)}</dl>
      <figcaption>{clicks === undefined ? "Counting…" : !all ? (yours ? "You’re the first. Everyone after you is counted here too." : "Nobody has pressed one yet.") : `${all === 1 ? "One person" : `${n(all)} people`} so far.`}</figcaption>
    </figure>
  );
}
