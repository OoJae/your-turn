// The lesson with the sixty payments: its title card. Its screens differ by one small word, so the page has to look twice as closely.
import { MONEY } from "../../lessons/money";
import type { Art } from "./art";
import { nearest } from "./read";

/** A battlement, for the castles of a goldfish. */
const castle = (x: number, y: number, s: number) => <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 0v-120h22v22h22v-22h22v22h22v-22h22v120zM40 0v-34a16 16 0 0 1 32 0v34" fill="#e79a2d" stroke="#2e1a10" strokeWidth={6 / s} strokeLinejoin="round" />;
/** A receipt that runs over the edge of the table, and the one who caused it. */
const Title = () => (
  <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A very long receipt, and beside it a goldfish in a bowl with three castles">
    <rect width="1280" height="720" fill="#f3e3b4" /><rect y="540" width="1280" height="180" fill="#8e2f14" /><path d="M0 540h1280" stroke="#2e1a10" strokeWidth="8" />
    <g stroke="#2e1a10" strokeWidth="8" strokeLinejoin="round"><path d="M250 70l20 22 20-22 20 22 20-22 20 22 20-22 20 22 20-22 20 22 20-22 20 22 20-22 20 22v520c0 60 60 60 60 120h-260c0-60-60-60-60-120z" fill="#fffaf0" /></g>
    <g stroke="#2e1a10" strokeWidth="9" strokeLinecap="round" opacity=".5">{[150, 200, 250, 300, 350, 400, 450, 500, 550].map((y, i) => <path key={y} d={`M286 ${y}h${[96, 70, 110, 84, 70, 102, 64, 90, 76][i]}M${[430, 446, 424, 440, 446, 418, 440, 446, 430][i]} ${y}H478`} />)}</g>
    <g><ellipse cx="880" cy="556" rx="230" ry="20" fill="#2e1a10" opacity=".3" /><path d="M700 250a250 250 0 0 0 60 290h240a250 250 0 0 0 60-290z" fill="#bfe0e2" stroke="#2e1a10" strokeWidth="8" strokeLinejoin="round" /><path d="M690 340a250 250 0 0 0 70 200h240a250 250 0 0 0 70-200z" fill="#7cc0c6" opacity=".7" />
      {castle(752, 534, 0.8)}{castle(842, 534, 1.15)}{castle(960, 534, 0.62)}
      <g stroke="#2e1a10" strokeWidth="6" strokeLinejoin="round"><path d="M900 340c-34-46-104-44-134 0 30 44 100 46 134 0l46-34c-8 24-8 44 0 68z" fill="#e8892f" /></g><circle cx="800" cy="330" r="13" fill="#fff" stroke="#2e1a10" strokeWidth="5" /><circle cx="797" cy="331" r="5" fill="#2e1a10" /><path d="M774 352q10 8 20 4" fill="none" stroke="#2e1a10" strokeWidth="5" strokeLinecap="round" />
      <path d="M688 250h384" stroke="#2e1a10" strokeWidth="12" strokeLinecap="round" /></g>
  </svg>
);
export const art: Art = { read: nearest(MONEY.watch, 0.0006, 0.0006), Title };
