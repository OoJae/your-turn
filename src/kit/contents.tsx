// The lesson with the goldfish's manual: its title card, and how to read its screen.
import { CONTENTS_PAGE } from "../../lessons/contents";
import { difference, part, type Box, type Pixels } from "../live/compare";
import type { Art } from "./art";
import { nearest, type Reader } from "./read";

/** The words of the open list and of the open menu, line by line. The line under the pointer turns blue, so one of them may look different. */
const LIST: Box[] = [141, 175, 207, 242, 273, 304, 336, 367, 399, 431, 464, 497].map((y) => ({ x: 12, y: y - 9, w: 140, h: 18 })), MENU: Box[] = [303, 331, 358, 385, 413, 440, 467].map((y) => ({ x: 455, y: y - 8, w: 164, h: 16 }));
const open = (now: Pixels, then: Pixels, lines: Box[]) => lines.filter((b) => difference(part(now, b), part(then, b), undefined, 60) > 0.02).length < 2;
const pages = nearest(CONTENTS_PAGE.watch);
/** First what stands on the page. Then the start needs its open list, and the open menu makes a screen of its own. */
export const read: Reader = (now, { menu, ...known }, last) => {
  const is = pages(now, known, last);
  if (is === "start") return open(now, known.start, LIST) ? is : undefined;
  return is === "styled" && menu && open(now, menu, MENU) ? "menu" : is;
};

/** The manual lies open, and the cat looks over its edge. */
const Title = () => (
  <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="An open book with a contents page. A ginger cat looks over its upper edge">
    <rect width="1280" height="720" fill="#f3e3b4" /><path d="M0 480h1280M0 560h1280M0 640h1280" stroke="#e79a2d" strokeWidth="26" opacity=".5" />
    <g stroke="#2e1a10" strokeWidth="7" strokeLinejoin="round"><path d="M838 176l-22-104 74 46h84l74-46-22 104c30 60 8 118-94 118s-124-58-94-118z" fill="#e8892f" /><path d="M890 118l8 34M932 114v36M974 118l-8 34" fill="none" /></g>
    <circle cx="893" cy="196" r="15" fill="#fff" stroke="#2e1a10" strokeWidth="5" /><circle cx="971" cy="196" r="15" fill="#fff" stroke="#2e1a10" strokeWidth="5" /><circle cx="889" cy="201" r="7" fill="#2e1a10" /><circle cx="967" cy="201" r="7" fill="#2e1a10" /><path d="M932 218l-9-8h18zM932 218v10M932 228c-6 8-14 8-20 3M932 228c6 8 14 8 20 3" stroke="#2e1a10" strokeWidth="4" fill="#2e1a10" fillOpacity="0" />
    <path d="M640 250c-120-50-300-50-430-10v400c130-40 310-40 430 10 120-50 300-50 430-10V240c-130-40-310-40-430 10z" fill="#fffaf0" stroke="#2e1a10" strokeWidth="8" strokeLinejoin="round" /><path d="M640 250v400" stroke="#2e1a10" strokeWidth="6" />
    <path d="M868 236c-8 22-4 40 12 40s20-16 14-40M972 236c-8 22-4 40 12 40s20-16 14-40" fill="#e8892f" stroke="#2e1a10" strokeWidth="6" />
    <g transform="rotate(-3 420 420)"><text x="425" y="338" textAnchor="middle" fontFamily="Caprasimo" fontSize="50" fill="#d4501a">Contents</text>
      <g stroke="#2e1a10" strokeWidth="9" strokeLinecap="round" opacity=".55"><path d="M270 400h110M270 460h150M270 520h90" /><path d="M410 400h130M450 460h90M390 520h150" strokeDasharray="1 19" /></g><g fontFamily="Caprasimo" fontSize="34" fill="#8e2f14"><text x="562" y="412">3</text><text x="562" y="472">4</text><text x="562" y="532">5</text></g></g>
    <g stroke="#2e1a10" strokeWidth="9" strokeLinecap="round" opacity=".35"><path d="M720 370h270M720 420h290M720 470h250M720 520h280" /></g>
  </svg>
);
export const art: Art = { read, Title };
