// The lesson with the birthdays: its title card, and how to read its screen. A mouse over the open list colours a line of it, so no photo of the screen could tell.
import { CHOSEN, SHEET } from "../../lessons/birthday";
import type { Pixels } from "../live/compare";
import type { Art } from "./art";
import { distances, type Reader } from "./read";

const at = ({ data, width }: Pixels, x: number, y: number) => { const i = (y * width + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
/** How much of the list has the colour of the cake, from 0 to 1. It may lie under the blue of a selection. */
export function cake(now: Pixels) { let n = 0, all = 0; for (let y = SHEET.y; y < SHEET.y + SHEET.h; y += 4) for (let x = SHEET.x; x < SHEET.x + SHEET.w; x += 4) { const [r, g, b] = at(now, x, y); all++; if (r > 205 && g > 120 && g < 185 && b < 90) n++; } return n / all; }
/** The box lies there as long as its dark title does. */
const box = (now: Pixels) => [600, 700, 1100, 1200].every((x) => { const [r, g, b] = at(now, x, 56); return r < 90 && g < 90 && b < 90; }) && at(now, 575, 640)[0] > 225;
/** The scroll bar of the open list. Nothing else is there. */
const open = (now: Pixels) => { let grey = 0; for (let y = 200; y < 640; y += 10) { const [r] = at(now, 1017, y); if (r < 175) grey++; } return grey > 30; };

export const read: Reader = (now, known) => {
  if (box(now)) {
    if (open(now)) return "start";
    const [best, next] = distances(now, { ...(known.twins && { twins: known.twins }), ...(known.loners && { loners: known.loners }) }, [CHOSEN]); return best && best.far < 0.05 && (!next || next.far - best.far > 0.01) ? best.name : undefined;
  }
  const much = cake(now); return much > 0.5 ? "others" : much > 0.02 && much < 0.2 ? "cake" : undefined;
};

/** One cake for two: two names on it, and a candle for each. */
const Title = () => (
  <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A birthday cake with two names on it, and two candles">
    <rect width="1280" height="720" fill="#8e2f14" /><path d="M0 0h1280v230c-107 50-213 50-320 0-107 50-213 50-320 0-107 50-213 50-320 0-107 50-213 50-320 0z" fill="#d4501a" /><path d="M0 0h1280v110c-107 40-213 40-320 0-107 40-213 40-320 0-107 40-213 40-320 0-107 40-213 40-320 0z" fill="#e79a2d" />
    <path d="M0 590h1280v130H0z" fill="#f5e9cb" />
    <ellipse cx="640" cy="606" rx="330" ry="34" fill="#2e1a10" opacity=".25" />
    <g stroke="#2e1a10" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="640" cy="592" rx="310" ry="30" fill="#fff6df" />
      <path d="M390 430v140c0 26 500 26 500 0V430z" fill="#c9793a" /><path d="M390 430c0-34 500-34 500 0v34c-22 34-62 30-72 0-14 42-66 38-78 2-12 46-72 46-84 0-14 38-66 38-80-2-12 38-66 42-80 0-14 32-64 34-106-34z" fill="#fff6df" />
      <path d="M560 250h26v150h-26zM694 250h26v150h-26z" fill="#fff" /><path d="M560 280l26 20M560 320l26 20M560 360l26 20M694 280l26 20M694 320l26 20M694 360l26 20" stroke="#d4501a" strokeWidth="8" />
      <path d="M573 188c22 26 22 50 0 54-22-4-22-28 0-54zM707 188c22 26 22 50 0 54-22-4-22-28 0-54z" fill="#ffd45e" />
    </g>
    <text x="640" y="546" textAnchor="middle" fontFamily="Caprasimo" fontSize="52" fill="#fff6df">Greta &amp; Sam</text>
  </svg>
);
export const art: Art = { read, Title };
