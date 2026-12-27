import { expect, test } from "vitest";
import { CANVAS, dim, ownStages, SAIL, sailColour, STAGES, WHITE } from "../lessons/old-photo";
import type { Pixels } from "../src/live/compare";
import { size } from "../src/photo/own/Cards";
import { brightest, learn, type Saved } from "../src/photo/own/photo";
import { about, beside, lean, tone } from "../src/photo/own/words";

const FADED = [188, 134, 130]; // the lesson's photo before a click, and after each of the six filmed ones, as averages of the real screen
const CLICKED = { sail: [145, 148, 152], sky: [140, 149, 152], hull: [142, 148, 153], sea: [153, 148, 147], boat: [150, 151, 149], jacket: [132, 170, 159] };
test("the teacher tells a good click from a bad one by the photo's average colour", () => {
  for (const good of ["sail", "sky", "hull", "sea", "boat"] as const) expect(about(FADED, CLICKED[good])).toBe("The pink is gone. Save it, or try another spot.");
  expect(about(FADED, CLICKED.jacket)).toBe("Now it leans to green. If that looks wrong, click something greyer.");
  expect(about(FADED, CLICKED.jacket, true)).toContain("tap something greyer");
  expect(about(FADED, [182, 150, 146])).toBe("Less pink, but not all of it is gone. Try something whiter.");
  expect(about(CLICKED.sail, [145, 149, 152])).toContain("Nothing changed");
  expect(about(CLICKED.sail, [148, 146, 141])).toContain("a little");
  expect(about(FADED, [172, 146, 144])).toBe("Most of the pink is gone. Save it, or try something whiter."); // less than half is left, and anybody can still see it
});
test("a click beside an upright photo is no click on something grey", () => {
  const p = photo(100, 60, (x) => (x < 40 || x >= 60 ? [58, 60, 61] : [120, 121, 119])), grey = [60, 60, 60];
  expect([[10, 30], [39.4, 30], [70, 5]].map(([x, y]) => beside(p, [x, y], grey))).toEqual([true, true, true]);
  expect([[40, 30], [50, 30], [59, 30]].map(([x, y]) => beside(p, [x, y], grey))).toEqual([false, false, false]); // the photo's own edge, and grey things in it
  p.data.set([60, 60, 60, 255], (30 * 100 + 50) * 4); expect(beside(p, [50, 30], grey)).toBe(false); // a single dot with just that grey
});
test("whoever gets back less than they gave is told", () => {
  const saved = (wide: number, high: number, full: boolean) => size({ of: { wide: 6000, high: 4050 }, wide, high, ...(full && { full: new Blob() }) } as Saved);
  expect(saved(6000, 4050, true)).toBe("6,000 × 4,050 dots. Your browser gave your own file the colours that GIMP made.");
  for (const full of [true, false]) expect(saved(4869, 3286, full)).toBe("4,869 × 3,286 dots, as large as this page can make it. Your file has 6,000 × 4,050.");
  expect(size({ of: { wide: 960, high: 648 }, wide: 960, high: 648 } as Saved)).toBe("960 × 648 dots, just as GIMP saved it.");
});
test("colours have the names people use", () => {
  expect([FADED, [190, 130, 160], [195, 175, 120], [190, 160, 120], [132, 170, 159], [120, 150, 175], [150, 130, 190]].map(lean)).toEqual(["pink", "pink", "yellow", "yellow", "green", "blue", "purple"]);
});
test("the grey around the photo is not part of it", () => {
  const p: Pixels = { data: new Uint8ClampedArray(1280 * 720 * 4).fill(60), width: 1280, height: 720 };
  for (let y = 200; y < 400; y++) for (let x = 300; x < 500; x++) p.data.set([200, 100, 50, 255], (y * 1280 + x) * 4);
  expect(tone(p, [60, 60, 60])).toEqual([200, 100, 50]);
  // And what it becomes with the white triangle at 0.6, in linear light: 200 is 0.578 of full light, so it turns nearly white.
  const [r, g, b] = tone(p, [60, 60, 60], 0.6); expect(r).toBeCloseTo(250.8, 1); expect(g).toBeCloseTo(127.0, 1); expect(b).toBeCloseTo(65.2, 1); // by the sRGB formula
  expect(tone(p, [60, 60, 60], 0.3)[0]).toBeCloseTo(255, 5);
  expect(CANVAS.x).toBeLessThan(300);
});

/** A photo with every kind of dot in it, a little uneven like a real one. */
function photo(w: number, h: number, dot: (x: number, y: number) => number[]): Pixels {
  const data = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set([...dot(x, y), 255], (y * w + x) * 4);
  return { data, width: w, height: h };
}
const plain = photo(320, 240, (x, y) => [50 + ((x * 7 + y) % 90) + y / 4, 40 + ((x + y * 3) % 80) + x / 8, 30 + ((x * 3 + y * 5) % 80) + y / 8]); // darker at the top left, like a photo
const levels = ({ data, width, height }: Pixels): Pixels => ({ width, height, data: data.map((v, i) => (i % 4 === 3 ? 255 : Math.round(255 * Math.min(1, v / 220) ** [1.4, 0.8, 0.7][i % 4]) + ((i * 13) % 3) - 1)) }); // what GIMP's Levels does, with a photo file's small errors
test("the browser learns what GIMP did to the colours", () => {
  const curve = learn(plain, levels(plain))!, want = levels(photo(256, 1, (x) => [x, x, x])).data;
  for (const v of [70, 100, 140, 190]) expect(Math.abs(curve[v] - want[v * 4])).toBeLessThan(4);
  for (const v of [50, 90, 150]) { expect(Math.abs(curve[256 + v] - want[v * 4 + 1])).toBeLessThan(4); }
});
test("GIMP and the browser may open the same file a little differently, and in a dark corner that shows", () => {
  const night = photo(320, 240, (x, y) => (x < 40 && y > 200 ? [8 + (x % 4), 6 + (y % 4), 2 + ((x + y) % 4)] : [...plain.data.subarray((y * 320 + x) * 4, (y * 320 + x) * 4 + 3)]));
  const steep = (p: Pixels, more = 0): Pixels => ({ ...p, data: p.data.map((v, i) => { const k = i / 4 | 0, corner = k % 320 < 16 && k / 320 > 224; return i % 4 === 3 ? 255 : Math.round(255 * ((v + (corner && i % 4 === 2 ? more : 0)) / 255) ** [1, 0.7, 0.45][i % 4]); }) });
  expect(learn(night, steep(night))).toBeDefined(); expect(learn(night, steep(night, 2))).toBeDefined(); // 9 steps off on average, as on a real computer
  const painted = steep(night, 2); for (let y = 226; y < 236; y++) for (let x = 2; x < 12; x++) painted.data.set([90, 90, 90, 255], (y * 320 + x) * 4);
  expect(learn(night, painted)).toBeUndefined();
});
test("it notices when GIMP did more than that: a dab of paint, a turned photo, a cut one", () => {
  const painted = levels(plain); for (let y = 100; y < 110; y++) for (let x = 50; x < 90; x++) painted.data.set([20, 20, 20, 255], (y * 320 + x) * 4);
  expect(learn(plain, painted)).toBeUndefined();
  expect(learn(plain, photo(240, 320, () => [9, 9, 9]))).toBeUndefined();
  const dots = (...spots: [number, number][]) => { const p = levels(plain); for (const [x, y] of spots) p.data.set([230, 230, 230, 255], (y * 320 + x) * 4); return learn(plain, p); };
  expect(dots([20, 30], [21, 30], [20, 31], [21, 31])).toBeUndefined(); expect(dots([60, 90], [61, 91], [62, 92], [63, 92])).toBeUndefined(); // a speck of dust, or a piece of a hair, that the visitor painted away
  expect(dots([20, 30], [90, 30], [200, 31], [21, 200])).toBeDefined(); // single dots, as a photo file makes them
  const cut = photo(325, 247, (x, y) => plain.data.subarray(((y % 240) * 320 + (x % 320)) * 4, ((y % 240) * 320 + (x % 320)) * 4 + 3) as unknown as number[]), edge = levels(cut); expect(learn(cut, edge)).toBeDefined();
  for (let y = 0; y < 247; y++) for (let x = 321; x < 325; x++) for (let c = 0; c < 3; c++) edge.data[(y * 325 + x) * 4 + c] += 40; expect(learn(cut, edge)).toBeUndefined(); // the last few dots at the edge count too
  expect(learn(plain, levels(photo(320, 240, (x, y) => [...plain.data.subarray(((239 - y) * 320 + 319 - x) * 4, ((239 - y) * 320 + 319 - x) * 4 + 3)])))).toBeUndefined();
});
test("the white triangle goes where the photo's brightest dots are, and not to a single reflection", () => {
  expect(brightest(photo(100, 100, () => [255, 255, 255]))).toBe(1);
  const dull = photo(100, 100, (x, y) => (x === 5 && y < 40 ? [255, 255, 255] : y < 50 ? [221, 165, 155] : [120, 70, 60])); // 40 bright dots of 10,000
  expect(brightest(dull)).toBeGreaterThan(0.55); expect(brightest(dull)).toBeLessThan(0.65); // the teacher took 0.625 for this sail
  expect(brightest(photo(10, 10, () => [3, 3, 3]))).toBe(0.2); // a black photo doesn't send it to the other end
});
test("the teacher's steps on another photo are the lesson's own, with the box back in its place", () => {
  const steps = ownStages(0.5);
  expect(steps["open Levels"].slice(4, 4 + STAGES["open Levels"].length)).toEqual(STAGES["open Levels"]); // after closing whatever is open
  expect(steps["open Levels"].at(-2)).toEqual(["place", "Levels", 753, 53]);
  expect(steps.brighter[0]).toEqual(["drag", 1269, 347, 1017, 347]); expect(ownStages(WHITE).brighter[0]).toEqual(STAGES.brighter[0]);
  expect(ownStages(0.98)).not.toHaveProperty("brighter"); // bright enough already
});
test("the page sees whether the teacher's settings are still in the box", () => {
  expect(SAIL).toEqual([287, 247]);
  expect(dim([221, 165, 155])).toBe(false); expect(dim([179, 134, 126])).toBe(true); // the big sail with them and without them
  expect([[221, 165, 155], [179, 134, 126]].map(sailColour)).toEqual(["pink", "pink"]);
});
