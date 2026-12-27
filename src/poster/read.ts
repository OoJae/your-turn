// Reads the pile of layers and the poster off the real screen, so that the teacher only says what is really there. No program in the computer tells the page anything.
// It knows the layers by the small pictures in GIMP's list, and the word by its orange. The film's last picture shows what both look like.
import { PHOTO, ROWS, THUMB } from "../../lessons/poster";
import { difference, part, type Pixels } from "../live/compare";

export const LAYERS = ["word", "sail", "photo"] as const; // as they lie in the film's last picture, from the top
export type Layer = (typeof LAYERS)[number];
const thumb = (row: number) => ({ ...THUMB, y: ROWS.y + row * ROWS.h + THUMB.y }), LOW = PHOTO.y + 190; // below that there is no word in the film
const orange = (d: Uint8ClampedArray, i: number) => d[i] > 185 && d[i + 1] > 40 && d[i + 1] < 135 && d[i + 2] < 90;

export type Known = { thumbs: [Layer, Pixels][]; dots: number; film: Pixels };
export const learn = (film: Pixels): Known => ({ film, thumbs: LAYERS.map((l, i) => [l, part(film, thumb(i))]), dots: word(film).dots });

/** The word on the poster: how many of its dots are in sight, and between which edges. */
function word({ data, width }: Pixels) {
  let dots = 0, from = Infinity, to = -Infinity;
  for (let y = PHOTO.y + 2; y < PHOTO.y + PHOTO.h - 2; y++) for (let x = PHOTO.x + 2; x < PHOTO.x + PHOTO.w - 2; x++) if (orange(data, (y * width + x) * 4)) { dots++; if (x < from) from = x; if (x > to) to = x; }
  return { dots, from, to };
}
/** Whether the photo and the sail lie where they always lay. Somebody may have pulled at the wrong layer, or moved everything out of sight. */
function still(now: Pixels, film: Pixels) {
  let other = 0, all = 0;
  for (let y = LOW; y < PHOTO.y + PHOTO.h - 4; y += 2) for (let x = PHOTO.x + 4; x < PHOTO.x + PHOTO.w - 4; x += 2) {
    const i = (y * now.width + x) * 4; if (orange(now.data, i)) continue;
    all++; if (Math.abs(now.data[i] - film.data[i]) > 45 || Math.abs(now.data[i + 1] - film.data[i + 1]) > 45 || Math.abs(now.data[i + 2] - film.data[i + 2]) > 45) other++;
  }
  return other / Math.max(1, all) < 0.04;
}

/** front: the word lies on top. behind: between the sail and the photo. under: at the bottom, where nobody sees it. */
export type State = "front" | "behind" | "under" | "unclear";
/** `held`: the layer that GIMP moves. `share`: how much of the word is in sight, from 0 to 1. `edge`: it leaves the photo on the right. `still`: everything else lies where it should. */
export type Pile = { state: State; held?: Layer; share: number; edge: boolean; still: boolean };
const STATES: Record<string, State> = { "word sail photo": "front", "sail word photo": "behind", "sail photo word": "under" };
export function read(now: Pixels, { thumbs, dots, film }: Known): Pile {
  const rows = LAYERS.map((_, row) => { const is = part(now, thumb(row)); let best: Layer | undefined, least = 0.2; for (const [l, t] of thumbs) { const d = difference(is, t, undefined, 48); if (d < least) { least = d; best = l; } } return best; });
  const held = LAYERS.map((_, row) => now.data[((ROWS.y + row * ROWS.h + 23) * now.width + 1200) * 4]), top = held.indexOf(Math.max(...held)), w = word(now);
  return { state: STATES[rows.join(" ")] ?? "unclear", held: held[top] - Math.min(...held) > 10 ? rows[top] : undefined, share: w.dots / dots, edge: w.to > PHOTO.x + PHOTO.w - 6, still: still(now, film) };
}
/** From here on somebody can read the year. */
export const READABLE = 0.85;
