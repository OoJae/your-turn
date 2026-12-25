// Everyone's sea: the pink photo, with a dot where each person clicked, in the colour their sea became.
import { SIZE } from "../../lessons/old-photo";
import type { Clicks, Mark } from "../live/desk";

const COLOURS = ["pink", "white", "green", "other"] as const;
const n = (x: number) => x.toLocaleString("en");

/** How many clicks, and what they did. The count is a few seconds behind, so it can't tell who was first. The dots can. */
export function words({ dots, totals: { white, green, pink, other } }: Clicks, mine: Mark[]) {
  const all = white + green + pink + other, rest = [green && `${n(green)} made it green`, other && `${n(other)} too warm`].filter(Boolean).join(", "), yours = mine.length ? ` The big ${mine.length > 1 ? "ones are" : "one is"} yours.` : "";
  if (dots.every((d) => mine.some(({ x, y }) => x === d % 1280 && y === Math.floor(d / 1280) % 720))) return mine.length ? "You’re the first. Everyone after you lands here too." : "Nobody has clicked yet.";
  return `${all === 1 ? "One click so far." : `${n(all)} clicks so far. ${n(white)} made the sea blue-grey${rest && `, ${rest}`}.`}${yours}`;
}

export function Sea({ clicks, mine }: { clicks?: Clicks | null; mine: Mark[] }) {
  // Each dot is one number: how far right, how far down and which colour, packed by convex/answers.ts.
  const dots = clicks?.dots.map((d, i) => <circle key={i} className={COLOURS[Math.floor(d / (1280 * 720))]} cx={d % 1280} cy={Math.floor(d / 1280) % 720} r="9" />);
  return (
    <figure className="card sea">
      <svg viewBox={`0 0 ${SIZE.w} ${SIZE.h}`} role="img" aria-label="The faded photo with a dot for every click">
        <image href="/film/sea.jpg" width={SIZE.w} height={SIZE.h} />
        {dots}
        {mine.map((m, i) => <circle key={`m${i}`} className={`${m.colour} mine`} cx={m.x} cy={m.y} r="13" />)}
      </svg>
      <figcaption><b>Everyone’s sea</b> {clicks ? words(clicks, mine) : clicks === null ? "No clicks to show yet." : "Counting the clicks…"}</figcaption>
    </figure>
  );
}
