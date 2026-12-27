// The lesson with Grandma Rose's tape: its title card, and how to read Audacity's window. The visitor may drag as far as they like, so no two screens are the same, and the page reads the wave itself.
import { TRACK } from "../../lessons/hiss";
import type { Pixels } from "../live/compare";
import type { Art } from "./art";
import type { Reader } from "./read";

const at = ({ data, width }: Pixels, x: number, y: number) => { const i = (y * width + x) * 4; return [data[i], data[i + 1], data[i + 2]]; }, near = (dot: number[], to: number[], by = 14) => dot.every((v, i) => Math.abs(v - to[i]) <= by);
const WAVE = [100, 100, 211], CHOSEN = [170, 195, 242], BAR = [59, 62, 63], { x: LEFT, w: LONG } = TRACK, TOP = 172, BOTTOM = 584; // colours, and where a row has no wave, however loud it is
const HISS = 56, SECOND = LONG / 15.72; // dots: the hiss is never higher than this. And how wide a second is
/** How high the wave is at each place, in dots. */
const wave = (p: Pixels) => Array.from({ length: LONG }, (_, i) => { let n = 0; for (let y = TOP; y < BOTTOM; y += 2) if (near(at(p, LEFT + i, y), WAVE, 40)) n += 2; return n; });
const share = (some: boolean[]) => some.filter(Boolean).length / Math.max(1, some.length), mean = (some: number[]) => some.reduce((a, b) => a + b, 0) / Math.max(1, some.length);

let first: { of: Pixels; is: number[] } | undefined; // the tape as it was. Measured once
export const read: Reader = (now, known) => {
  if (first?.of !== known.start) first = { of: known.start, is: wave(known.start) };
  const was = first.is, chosen = Array.from({ length: LONG }, (_, i) => near(at(now, LEFT + i, TOP), CHOSEN)), is = wave(now), same = (from: number, to: number) => share(is.slice(from, to).map((h, i) => Math.abs(h - was[from + i]) <= 8)) > 0.96;
  if ([420, 520, 830].every((x) => near(at(now, x, 141), BAR))) { // the box is open. It lies on the wave, so only the left part can be seen
    const free = 200, ready = Array.from({ length: 40 }, (_, i) => at(now, 755 + i, 563)).some(([r]) => r < 110); // the letters of OK are dark as soon as it can be pressed
    return ready && same(0, free) && share(chosen.slice(0, free)) > 0.96 ? "box" : undefined;
  }
  if (same(0, LONG)) {
    const long = chosen.filter(Boolean).length, words = chosen.filter((c, i) => c && was[i] > HISS).length;
    return long < 4 ? "start" : words > 2 ? "voice" : long < SECOND * 0.45 ? "short" : "quiet";
  }
  // The hiss is out: hardly anything is left before her first word. Then it depends on how much of her is left.
  const loud = was.map((h, i) => [h, is[i]]).filter(([h]) => h > 80), left = mean(loud.map(([, h]) => h)) / mean(loud.map(([h]) => h));
  if (mean(is.slice(8, 150)) > 14 || left > 0.95) return undefined;
  return left > 0.33 ? "clean" : left > 0.02 ? "ruined" : undefined;
};
/** The green mark over the wave, which only runs while Audacity plays. */
export const playhead = (now: Pixels) => { const green = Array.from({ length: LONG }, (_, i) => i).filter((i) => { const [r, g, b] = at(now, LEFT + i, 122); return g > 185 && g - r > 55 && g - b > 55; }); return green.length > 3 && green.length < 14 ? (green[0] + green.at(-1)!) / 2 / LONG : undefined; };

/** A tape recorder on the kitchen table, a walnut cake, and the one who speaks. */
const reel = (x: number, y: number) => <g transform={`translate(${x} ${y})`} stroke="#2e1a10" strokeWidth="7" strokeLinejoin="round"><circle r="92" fill="#8e2f14" /><circle r="58" fill="#fffaf0" />{[0, 120, 240].map((a) => <path key={a} transform={`rotate(${a})`} d="M-10-52h20v30h-20z" fill="#2e1a10" />)}<circle r="15" fill="#2e1a10" /></g>;
const Title = () => (
  <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A tape recorder on a table. A thick band of noise comes out of it, and beside it stands a walnut cake">
    <rect width="1280" height="720" fill="#f3e3b4" /><rect y="560" width="1280" height="160" fill="#d4501a" /><path d="M0 560h1280" stroke="#2e1a10" strokeWidth="8" />
    <path d="M0 214h1280" stroke="#e79a2d" strokeWidth="64" /><path d={`M0 214${[60, 130, 40, 150, 90, 170, 50, 120, 70, 160, 100, 44, 140, 80, 120, 60].map((h, i) => `L${40 + i * 80} ${214 - h}L${80 + i * 80} ${214 + h * 0.8}`).join("")}`} fill="none" stroke="#2e1a10" strokeWidth="9" strokeLinejoin="round" opacity=".8" />
    <g stroke="#2e1a10" strokeWidth="8" strokeLinejoin="round"><rect x="150" y="300" width="600" height="280" rx="26" fill="#3f6f8c" /><rect x="180" y="500" width="540" height="56" rx="10" fill="#fffaf0" /><path d="M230 500v56M300 500v56M370 500v56M440 500v56" /></g>
    {reel(300, 396)}{reel(600, 396)}<path d="M300 488Q450 520 600 488" fill="none" stroke="#2e1a10" strokeWidth="7" /><circle cx="640" cy="528" r="14" fill="#d4501a" stroke="#2e1a10" strokeWidth="6" />
    <g stroke="#2e1a10" strokeWidth="8" strokeLinejoin="round"><ellipse cx="985" cy="574" rx="200" ry="22" fill="#fffaf0" /><path d="M830 470v90c0 26 310 26 310 0v-90z" fill="#8a5a2b" /><path d="M830 512c60 22 250 22 310 0" fill="none" stroke="#fffaf0" strokeWidth="14" /><ellipse cx="985" cy="470" rx="155" ry="36" fill="#fffaf0" />
      {[[900, 462], [960, 482], [1025, 460], [1075, 478], [985, 452]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y})`} d="M-22 0c0-20 44-20 44 0s-44 20-44 0zM0-14v28" fill="#c98a3f" strokeWidth="5" />)}</g>
  </svg>
);
export const art: Art = { read, playhead, Title };
