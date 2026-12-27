// The lesson with the name cards: its title card, and how to read its screen.
import { CARDS, CHOSEN } from "../../lessons/cards";
import { part, type Pixels } from "../live/compare";
import type { Art } from "./art";
import { nearest, type Reader } from "./read";

/** The button only fills the cards while the lines of the list are chosen, and those are blue. Whoever chose others has to be helped first. */
const chosen = (now: Pixels) => { const { data } = part(now, CHOSEN); let blue = 0; for (let i = 0; i < data.length; i += 4) if (data[i + 2] > data[i] + 80) blue++; return blue > (data.length / 4) * 0.9; };
const cards = nearest([CARDS], 0.012, 0.002);
export const read: Reader = (now, known, last) => { const is = cards(now, known, last); return is === "start" && !chosen(now) ? undefined : is; };

const NAMES = ["Maya", "Tunde", "Zoe", "Ada", "Leo", ""];
/** Folded cards on a table. The last one has no name yet. */
const Title = () => (
  <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Six folded name cards on a table. Five have names, and the last one is still empty">
    <rect width="1280" height="720" fill="#d4501a" /><circle cx="640" cy="262" r="430" fill="#e79a2d" /><circle cx="640" cy="262" r="330" fill="#f0bd5a" /><rect y="262" width="1280" height="458" fill="#8e2f14" /><path d="M0 262h1280" stroke="#2e1a10" strokeWidth="8" />
    {NAMES.map((name, i) => {
      const x = 190 + (i % 3) * 320, y = i < 3 ? 190 : 420;
      return (
        <g key={i} stroke="#2e1a10" strokeWidth="7" strokeLinejoin="round"><path d={`M${x + 24} ${y - 34}h220l24 34h-268z`} fill="#dcc48e" /><path d={`M${x} ${y}h268v136h-268z`} fill={name ? "#fffaf0" : "#f5e9cb"} strokeDasharray={name ? undefined : "18 14"} />
          {name ? <text x={x + 134} y={y + 86} textAnchor="middle" fontFamily="Caprasimo" fontSize="58" fill="#d4501a" stroke="none">{name}</text> : <text x={x + 134} y={y + 92} textAnchor="middle" fontFamily="Caprasimo" fontSize="68" fill="#e79a2d" stroke="none">?</text>}
        </g>
      );
    })}
  </svg>
);
export const art: Art = { read, Title };
