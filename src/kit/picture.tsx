// The lesson with the lost cat: its title card, and where the cat is on the page. Its picture can lie anywhere, so no photo of the screen could tell.
import { HOME, PAGE, SIDE, WRAPS } from "../../lessons/picture";
import type { Pixels } from "../live/compare";
import type { Art } from "./art";
import { distances, nearest, type Reader } from "./read";

const teal = (d: Uint8ClampedArray, i: number) => d[i + 1] - d[i] > 45 && d[i + 2] - d[i] > 40 && d[i + 1] < 175 && d[i] < 95; // the wall behind the cat
/** The middle of the cat's picture. Its left and right walls are full columns of that colour. The edges of the letters have a little of every colour, but never so much of one. */
export function cat({ data, width }: Pixels) {
  const count = (across: boolean, from: number, to: number, least: number) => {
    const at: number[] = [], [a, b] = across ? [PAGE.x, PAGE.x + PAGE.w] : [PAGE.y, PAGE.y + PAGE.h];
    for (let i = a; i < b; i += 2) { let n = 0; for (let k = from; k < to; k += 2) if (teal(data, (across ? k * width + i : i * width + k) * 4)) n++; if (n >= least) at.push(i); }
    return at.length > 8 ? [at[0], at.at(-1)!] : undefined;
  }, wide = count(true, PAGE.y, PAGE.y + PAGE.h, 40), high = wide && count(false, wide[0], wide[1], 22);
  return wide && high && { x: (wide[0] + wide[1]) / 2, y: (high[0] + high[1]) / 2, w: wide[1] - wide[0] };
}
/** Which of the six buttons is down. They are only there while the picture is chosen. */
export const wrap = ({ data, width }: Pixels) => { const light = WRAPS.map(([x, y]) => { let s = 0; for (let u = -12; u <= 12; u += 2) s += data[((y - 13) * width + x + u) * 4]; return s / 13; }), least = Math.min(...light), at = light.indexOf(least), others = light.filter((_, i) => i !== at); return least < 226 && Math.min(...others) - least > 12 ? at : undefined; };

const plain = nearest([PAGE]);
export const read: Reader = (now, known, last) => {
  const at = cat(now), how = wrap(now); if (!at || at.w < SIDE * 0.75) return; // smaller: they pulled at one of its corners
  const moved = Math.hypot(at.x - HOME[0], at.y - HOME[1]) > 14;
  if (how === undefined) return moved ? undefined : plain(now, known, last); // no buttons in sight: the words tell
  if (how === 5) return "covers";
  if (how === 1 || how === 2 || how === 3) return moved ? "moved" : "flow";
  return moved ? "hole" : distances(now, known, [PAGE])[0].name === "start" ? "start" : undefined;
};

const Cat = () => <g stroke="#2e1a10" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round"><path d="M104 386c-6-90 30-138 96-138s102 48 96 138z" fill="#e0802a" /><path d="M160 386c-14-60 4-104 40-104s54 44 40 104z" fill="#fff6e4" stroke="none" /><path d="M104 128 94 40l66 46zM296 128l10-88-66 46z" fill="#e0802a" /><ellipse cx="200" cy="164" rx="112" ry="96" fill="#e0802a" /><path d="M200 262c-44 0-66-20-66-44s28-36 66-36 66 12 66 36-22 44-66 44z" fill="#fff6e4" stroke="none" /><path d="M200 74v34M170 80l6 26M230 80l-6 26" stroke="#a8480f" strokeWidth="9" fill="none" /><ellipse cx="154" cy="160" rx="22" ry="25" fill="#f3e07a" /><ellipse cx="246" cy="160" rx="22" ry="25" fill="#f3e07a" /><ellipse cx="157" cy="160" rx="7" ry="19" fill="#2e1a10" stroke="none" /><ellipse cx="243" cy="160" rx="7" ry="19" fill="#2e1a10" stroke="none" /><path d="M188 198h24l-12 13z" fill="#d4501a" /><path d="M200 211v10c-4 12-20 12-26 4M200 221c4 12 20 12 26 4M140 206l-58-10M140 218l-56 10M260 206l58-10M260 218l56 10" fill="none" strokeWidth="4" /></g>;
/** A lamp post at night, with the flyer on it. */
const Title = () => (
  <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A flyer with a ginger cat on a lamp post at night: have you seen Biscuit?">
    <rect width="1280" height="720" fill="#1f3b46" /><circle cx="640" cy="60" r="330" fill="#e79a2d" opacity=".16" /><circle cx="640" cy="60" r="210" fill="#e79a2d" opacity=".22" />
    <path d="M0 560h150v-90l70-50 70 50v90h90V430h130v130h290V400l80-60 80 60v160h110V450h110v110h200v160H0z" fill="#142a33" /><path d="M250 480h26v30h-26zM430 460h26v30h-26zM820 440h26v30h-26zM1050 480h26v30h-26z" fill="#e79a2d" />
    <path d="M622 0h36v720h-36z" fill="#0d1c22" />
    <g transform="translate(470 120) rotate(-3 170 230)"><rect width="340" height="470" fill="#fffaf0" stroke="#2e1a10" strokeWidth="5" /><text x="170" y="64" textAnchor="middle" fontFamily="Caprasimo" fontSize="44" fill="#d4501a">Have you</text><text x="170" y="112" textAnchor="middle" fontFamily="Caprasimo" fontSize="44" fill="#d4501a">seen Biscuit?</text><g transform="translate(45 134) scale(.62)"><rect width="400" height="386" fill="#3b8f8b" stroke="#2e1a10" strokeWidth="7" /><Cat /></g><path d="M40 400h260M40 420h230M40 440h190" stroke="#2e1a10" strokeWidth="6" opacity=".45" /><path d="M130-16h80v36h-80z" fill="#e8d9ae" opacity=".9" /></g>
  </svg>
);
export const art: Art = { read, Title };
