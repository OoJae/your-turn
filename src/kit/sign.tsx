// The lesson with the goldfish's papers: its title card, and how to read its screen. The note can only have four colours, so that tells more than any photo.
import { isInk, NOTE } from "../../lessons/sign";
import type { Pixels } from "../live/compare";
import type { Art } from "./art";
import type { Reader } from "./read";

const CHOSEN = [840, 346], TOOL = [769, 114]; // the colour in GIMP's box, and the Move tool's corner, which is darker while no box is open
export const read: Reader = ({ data, width }, _, last) => {
  const at = ([x, y]: number[]) => { const i = (y * width + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
  let all = 0, yellow = 0, pale = 0, white = 0, ink = 0;
  for (let y = NOTE.y + 2; y < NOTE.y + NOTE.h - 2; y += 2) for (let x = NOTE.x + 2; x < NOTE.x + NOTE.w - 2; x += 2) { const [r, g, b] = at([x, y]); all++; if (r > 230 && g > 200 && b < 100) yellow++; else if (r > 230 && g > 200 && b < 200) pale++; else if (r > 235 && g > 235 && b > 235) white++; else if (isInk(r, g, b)) ink++; }
  const [r, g, b] = at(CHOSEN), closed = at(TOOL)[0] < 45;
  if (pale > all / 2) return r > 240 && g > 240 && b > 240 ? "start" : undefined;
  if (yellow > all / 2) return !closed && b > r + 40 ? "ink" : undefined;
  if (white < all * 0.7 || ink < all * 0.02) return;
  return closed ? "signed" : r > 240 && b < 100 ? "clean" : last === "clean" || last === "signed" ? last : undefined; // they may push the box around
};

/** Gerald in his bowl, and the papers beside him. */
const Title = () => (
  <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A goldfish in a round bowl looks at a form with a yellow note on it">
    <rect width="1280" height="720" fill="#e79a2d" /><rect y="560" width="1280" height="160" fill="#8e2f14" /><rect y="560" width="1280" height="12" fill="#2e1a10" opacity=".35" />
    <g stroke="#2e1a10" strokeWidth="7"><path d="M250 235c-90 60-130 150-110 235 15 62 60 100 110 112h240c50-12 95-50 110-112 20-85-20-175-110-235z" fill="#fff" fillOpacity=".5" /><path d="M150 330c60 26 120-18 200 0s160 22 238 0c26 100-10 230-98 252H250c-88-22-124-152-100-252z" fill="#8fc7d6" /><path d="M236 235h268" strokeWidth="14" strokeLinecap="round" /></g>
    <g transform="translate(372 450)"><path d="M-78 0l-74-52 20 52-20 52z" fill="#d4501a" /><path d="M-20-44l38-40 34 46z" fill="#d4501a" /><ellipse rx="92" ry="54" fill="#ee8126" /><circle cx="50" cy="-12" r="15" fill="#fff" /><circle cx="55" cy="-10" r="8" fill="#2e1a10" /><path d="M62 22c10 2 18-2 22-10" stroke="#2e1a10" strokeWidth="5" fill="none" strokeLinecap="round" /></g>
    <g fill="none" stroke="#fff" strokeWidth="6"><circle cx="500" cy="396" r="11" /><circle cx="524" cy="362" r="7" /></g>
    <g transform="rotate(5 900 370)">
      <rect x="720" y="110" width="400" height="500" fill="#fffaf0" stroke="#2e1a10" strokeWidth="7" /><text x="920" y="192" textAnchor="middle" fontFamily="Caprasimo" fontSize="46" fill="#d4501a">Adoption</text>
      <path d="M770 245h290M770 290h240M770 335h270" stroke="#2e1a10" strokeWidth="9" strokeLinecap="round" opacity=".5" />
      <rect x="756" y="396" width="270" height="150" fill="#ffde4a" stroke="#2e1a10" strokeWidth="5" transform="rotate(-6 890 470)" /><path d="M800 505c20-60 40-80 46-60s-20 60 4 54 26-50 40-40-10 44 10 40 40-60 54-44-4 40 34 20" fill="none" stroke="#182468" strokeWidth="9" strokeLinecap="round" />
    </g>
  </svg>
);
export const art: Art = { read, Title };
