// The lesson with the secret: its title card, and how to read its screen. The bar can lie anywhere, so no photo of the screen could tell.
import { PAGE, WORD } from "../../lessons/secret";
import type { Box } from "../../lessons/kit";
import type { Pixels } from "../live/compare";
import type { Art } from "./art";
import type { Reader } from "./read";

const count = ({ data, width }: Pixels, b: Box, is: (r: number, g: number, b: number) => boolean) => { let n = 0; for (let y = b.y; y < b.y + b.h; y += 2) for (let x = b.x; x < b.x + b.w; x += 2) { const i = (y * width + x) * 4; if (is(data[i], data[i + 1], data[i + 2])) n++; } return n; };
const black = (r: number, g: number, b: number) => r < 30 && g < 30 && b < 30, brown = (r: number, g: number, b: number) => r > 115 && r < 175 && g < 100 && b < 80 && r - g > 60, blue = (r: number, _: number, b: number) => r > 195 && b - r > 10, orange = (r: number, g: number, b: number) => r > 190 && g > 60 && g < 110 && b < 60;
const WHOLE = 80; // so many of the dots of "ketchup", if nothing lies on it

export const read: Reader = (now, _, last) => {
  if (count(now, { x: PAGE.x, y: PAGE.y, w: 760, h: 110 }, orange) < 1500) return; // the heading is gone, so this isn't the recipe
  const word = count(now, WORD, brown), covered = count(now, WORD, black) > 60;
  if (word > WHOLE * 0.8) return count(now, { x: 455, y: 478, w: 90, h: 24 }, blue) > 150 ? "chosen" : "bare";
  if (last === "empty" && word < WHOLE * 0.1) return "empty"; // they may put the bar back. There is nothing under it
  return covered ? "start" : word < WHOLE * 0.1 ? "empty" : undefined;
};

/** The recipe on the fridge, and somebody lifts the bar. */
const Title = () => (
  <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A recipe on a kitchen wall, with a black bar over one word. Two eyes look out from under it">
    <rect width="1280" height="720" fill="#3f8a63" /><path d="M0 120h1280M0 240h1280M0 360h1280M0 480h1280M0 600h1280M120 0v720M280 0v720M440 0v720M600 0v720M760 0v720M920 0v720M1080 0v720M1240 0v720" stroke="#2f6b4c" strokeWidth="5" />
    <g transform="rotate(-2 640 360)">
      <rect x="340" y="70" width="600" height="580" fill="#fffaf0" stroke="#2e1a10" strokeWidth="6" /><circle cx="640" cy="98" r="15" fill="#d4501a" stroke="#2e1a10" strokeWidth="5" />
      <text x="640" y="190" textAnchor="middle" fontFamily="Caprasimo" fontSize="60" fill="#d4501a">Walnut cake</text>
      <path d="M400 260h330M400 310h400M400 360h270" stroke="#2e1a10" strokeWidth="9" strokeLinecap="round" opacity=".5" />
      <text x="400" y="450" fontFamily="Caprasimo" fontSize="38" fill="#2e1a10">and a spoonful of</text>
      <g stroke="#2e1a10" strokeWidth="5"><circle cx="600" cy="527" r="24" fill="#fff" /><circle cx="672" cy="527" r="24" fill="#fff" /><circle cx="607" cy="535" r="9" fill="#2e1a10" /><circle cx="679" cy="535" r="9" fill="#2e1a10" /></g>
      <path d="M410 532l458-14 3 82-458 14z" fill="#111" />
    </g>
  </svg>
);
export const art: Art = { read, Title };
