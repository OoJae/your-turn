// The lesson with the twelve slides: its title card, and how to read its screen. Any colour will do, so the reader asks where on the screen the visitor is, and then what colour is there.
import { BROWN, NEW, SLIDES } from "../../lessons/slides";
import { difference, part, type Box, type Pixels } from "../live/compare";
import type { Art } from "./art";
import type { Reader } from "./read";

type Colour = [r: number, g: number, b: number];
/** What makes each place: words that stay the same whatever the colour. */
const BOX: Box[] = [{ x: 330, y: 170, w: 90, h: 52 }, { x: 500, y: 126, w: 300, h: 26 }, { x: 720, y: 168, w: 270, h: 20 }, { x: 990, y: 648, w: 90, h: 30 }], VIEW: Box[] = [{ x: 200, y: 136, w: 330, h: 30 }, { x: 1020, y: 384, w: 170, h: 28 }], SORTER: Box[] = [{ x: 200, y: 98, w: 134, h: 34 }, { x: 20, y: 143, w: 80, h: 14 }, { x: 460, y: 143, w: 80, h: 14 }, { x: 20, y: 387, w: 80, h: 14 }];
/** Four dots of plain colour on the large slide, and one on each of the twelve small ones. */
const LARGE: [number, number][] = [[212, 246], [850, 246], [850, 598], [640, 246]], SMALL = Array.from({ length: 12 }, (_, i): [number, number] => [196 + 221 * (i % 4), 238 + 122 * Math.floor(i / 4)]);
const at = ({ data, width }: Pixels, [x, y]: readonly [number, number]): Colour => { const i = (y * width + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
const far = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.max(...[0, 1, 2].map((i) => Math.abs(a[i] - b[i])));
/** The one colour of all these places, if they have only one. */
const only = (now: Pixels, places: [number, number][]) => { const [first, ...others] = places.map((p) => at(now, p)); return others.every((c) => far(c, first) < 6) ? first : undefined; };
/** How well white letters stand out on it, as the rules for web pages measure it. Below 3, even large ones are hard to read. */
export const contrast = (c: ArrayLike<number>) => { const [r, g, b] = Array.from(c, (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05); };
export const read: Reader = (now, known) => {
  const like = (then: Pixels | undefined, boxes: Box[]) => !!then && boxes.every((b) => difference(part(now, b), part(then, b), undefined, 60) < 0.06), which = (c: Colour | undefined, brown: string | undefined, good: string, bad: string) => (!c ? undefined : far(c, BROWN) < 6 ? brown : contrast(c) < 3 ? bad : good);
  if (like(known.start, BOX)) return which(at(now, NEW), "start", "picked", "pale");
  if (like(known.master, VIEW)) return which(only(now, LARGE), "brown", "master", "faint");
  if (like(known.closed, VIEW)) return which(only(now, LARGE), undefined, "closed", "faint");
  if (like(known.all, SORTER)) return which(only(now, SMALL), undefined, "all", "faint");
};

/** A dog with a stack of cards, and all of them as brown as he is. */
const Title = () => (
  <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A fan of twelve brown cards. A small dog looks over the last one">
    <rect width="1280" height="720" fill="#f0c9a0" /><path d="M0 560h1280v160H0z" fill="#d4501a" /><path d="M0 560h1280" stroke="#2e1a10" strokeWidth="8" />
    <g transform="translate(850 330)" stroke="#2e1a10" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-90 250c-10-110 10-170 90-170s110 60 100 170z" fill="#fff8e7" /><path d="M96 200c50-10 80-50 70-90" fill="none" strokeWidth="22" /><path d="M96 200c50-10 80-50 70-90" fill="none" stroke="#fff8e7" strokeWidth="8" />
      <path d="M-70 252c-24 0-30-34 0-34h40c24 0 24 34 0 34zM70 252c24 0 30-34 0-34h-40c-24 0-24 34 0 34z" fill="#fff8e7" /><path d="M-98-40c0-70 40-104 98-104s98 34 98 104-36 124-98 124-98-54-98-124z" fill="#fff8e7" /><path d="M-84-110c-50-4-76 40-72 110 2 34 40 34 54 6 14-30 20-70 18-116zM84-110c50-4 76 40 72 110-2 34-40 34-54 6-14-30-20-70-18-116z" fill="#8e5a2e" />
      <path d="M0-144c40 0 70 16 86 46-14 50-60 60-72 20z" fill="#8e5a2e" /><circle cx="-36" cy="-36" r="9" fill="#2e1a10" /><circle cx="38" cy="-36" r="9" fill="#2e1a10" /><path d="M-18 4h36l-18 20z" fill="#2e1a10" /><path d="M0 24c-2 22-26 26-36 12M0 24c2 22 26 26 36 12" fill="none" /><path d="M-12 44c0 34 26 34 26 0" fill="#d4501a" />
    </g>
    <g stroke="#2e1a10" strokeWidth="6" strokeLinejoin="round">{Array.from({ length: 12 }, (_, i) => <rect key={i} x={-150} y={-440} width={300} height={176} rx={8} fill="#8a7f70" transform={`translate(470 760) rotate(${-42 + i * 5.2})`} />)}</g>
    <g transform="translate(470 760) rotate(15.2)"><text x="-124" y="-352" fontFamily="Caprasimo" fontSize="72" fill="#fff">12</text><g fontFamily="Caprasimo" fontSize="27" fill="#fff"><text x="-124" y="-316">His name is</text><text x="-124" y="-284">already Gravy</text></g></g>
  </svg>
);
export const art: Art = { read, Title };
