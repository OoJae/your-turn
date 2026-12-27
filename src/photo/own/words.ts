// What the teacher says about the visitor's own photo. Nobody told the teacher what is on it, so the words are only about the colours, which the page can measure.
import { CANVAS, type Spot } from "../../../lessons/old-photo";
import type { Pixels } from "../../live/compare";

const click = (phone: boolean) => (phone ? "tap" : "click"), Click = (phone: boolean) => (phone ? "Tap" : "Click");
export const OWN = {
  pick: "Which photo shall we bring back?",
  unreadable: "I can’t open that one. Try a JPG or a PNG.",
  sending: "Your photo is on its way into GIMP.",
  fresh: "GIMP is starting again for you. That can take 20 seconds.",
  computer: "Your computer is on its way. Your photo goes straight in.",
  again: "More had changed than I can take back, so your photo goes in once more.",
  yours: (phone: boolean) => `Your turn. ${Click(phone)} something in it that should be white or grey.`,
  beside: (phone: boolean) => `That was beside your photo. ${Click(phone)} something in it.`,
  closed: "The box closed. No harm done, I’ll open it again.",
  reset: "That took my settings back too. I’ll set them again.",
  back: "One step back, and the grey dropper once more.",
  kept: "Kept. Now save your photo.",
  saving: "GIMP is saving it.",
  late: "Your time is nearly up, so I’m saving it for you.",
  saved: "There it is. Slide to compare.",
  failed: "That didn’t work. Try once more, or take another photo.",
  anew: (reason: string) => `${reason} Choose a photo, and I’ll get you another computer.`,
  still: "This computer is still yours. Bring your own photo.",
};

/** The photo's average colour on the screen. The even grey that GIMP shows around it doesn't count. `white`: what it will be once the teacher has pulled the white triangle there. */
export function tone({ data, width }: Pixels, around: number[], white = 1) {
  const light = (v: number) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4) / white, shade = Array.from({ length: 256 }, (_, v) => (white === 1 ? v : 255 * (light(v) <= 0.0031308 ? 12.92 * light(v) : 1.055 * Math.min(1, light(v)) ** (1 / 2.4) - 0.055)));
  const sum = [0, 0, 0], { x, y, w, h } = CANVAS; let n = 0;
  for (let v = y; v < y + h; v += 4) for (let u = x; u < x + w; u += 4) { const i = (v * width + u) * 4; if ([0, 1, 2].some((c) => Math.abs(data[i + c] - around[c]) > 6)) { n++; for (let c = 0; c < 3; c++) sum[c] += shade[data[i + c]]; } }
  return sum.map((s) => s / Math.max(1, n));
}
/** Whether a click landed on that grey, beside the photo: most of a small patch, because a single dot of a photo can be just as grey. */
export function beside({ data, width }: Pixels, spot: Spot, around: number[]) {
  const [x, y] = spot.map(Math.round); let grey = 0;
  for (let v = y - 4; v <= y + 4; v++) for (let u = x - 4; u <= x + 4; u++) if ([0, 1, 2].every((c) => Math.abs(data[(v * width + u) * 4 + c] - around[c]) <= 6)) grey++;
  return grey > 40; // of 81. One dot beside a straight edge it is 45, and on the photo's first dot 36.
}
const strength = (t: number[]) => Math.max(...t) - Math.min(...t);
/** What people call it when a whole photo leans to this colour. */
export function lean([r, g, b]: number[]) {
  const hue = (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI, h = (hue + 360) % 360;
  return h < 25 || h >= 290 ? "pink" : h < 70 ? "yellow" : h < 170 ? "green" : h < 250 ? "blue" : "purple";
}
export const moved = (a: number[], b: number[]) => Math.max(...a.map((v, c) => Math.abs(v - b[c])));

/** The answer to a click: what the photo's average colour was before it, and what it is now. */
export function about(before: number[], after: number[], phone = false) {
  const was = strength(before), is = strength(after), now = lean(after);
  if (moved(before, after) < 2) return `Nothing changed, so that spot was grey already. ${Click(phone)} another one, or save your photo.`;
  if (is > 20 && is > was / 2) return now === lean(before) && is < was ? `Less ${now}, but not all of it is gone. Try something whiter.` : `Now it leans to ${now}. If that looks wrong, ${click(phone)} something greyer.`;
  if (is > 20 && was > 14 && now === lean(before)) return `Most of the ${now} is gone. Save it, or try something whiter.`; // skin and wood stay warm even after a good click
  return `${was > 14 ? `The ${lean(before)} is gone.` : "That changed the colours a little."} Save it, or try another spot.`;
}
