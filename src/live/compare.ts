export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
export const SAME = 0.002; // at most 0.2% of the dots may differ between film and live screen. The clock in the corner always does.
export type Box = { x: number; y: number; w: number; h: number };

/** One number a dot. Nearly all dots stay the same from one look to the next, so this makes looking three times faster. */
const whole = ({ data }: Pixels) => new Uint32Array(data.buffer, data.byteOffset, data.length >> 2);
/** Share of dots (0 to 1) that clearly differ. `skip` is a part of the screen to leave out. */
export function difference(a: Pixels, b: Pixels, skip?: Box, tolerance = 24) {
  if (a.width !== b.width || a.height !== b.height) return 1;
  const p = whole(a), q = whole(b);
  let n = 0, seen = 0;
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) {
    if (skip && x >= skip.x && x < skip.x + skip.w && y >= skip.y && y < skip.y + skip.h) continue;
    const k = y * a.width + x, i = k * 4; seen++;
    if (p[k] === q[k]) continue;
    if (Math.abs(a.data[i] - b.data[i]) > tolerance || Math.abs(a.data[i + 1] - b.data[i + 1]) > tolerance || Math.abs(a.data[i + 2] - b.data[i + 2]) > tolerance) n++;
  }
  return n / seen;
}

/** A part of the screen as a picture of its own. */
export function part(p: Pixels, { x, y, w, h }: Box): Pixels {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let v = 0; v < h; v++) data.set(p.data.subarray(((y + v) * p.width + x) * 4, ((y + v) * p.width + x + w) * 4), v * w * 4);
  return { data, width: w, height: h };
}

/** A coarse copy of a part of the screen: every 12th dot. Enough to recognise the photo, and small enough to send along with the film. */
export function sample(p: Pixels, b: Box, up = 0, gap = 12): Pixels {
  const w = Math.floor(b.w / gap), h = Math.floor(b.h / gap), data = new Uint8ClampedArray(w * h * 4);
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const i = ((b.y + v * gap + gap / 2 + up) * p.width + b.x + u * gap + gap / 2) * 4; data.set(p.data.subarray(i, i + 4), (v * w + u) * 4); }
  return { data, width: w, height: h };
}

/** Does this part of the screen look like `then`? After an undo or a redo, GIMP may show the photo one dot higher or lower. */
export const alike = (now: Pixels, then: Pixels, box: Box, most = 0.015) => [0, -1, 1].some((up) => difference(part(now, { ...box, y: box.y + up }), then) < most);

/** The middle colour of a small square, so one odd dot doesn't matter. */
export function colourAt(p: Pixels, [x, y]: readonly number[], reach = 6) {
  const of: number[][] = [[], [], []];
  for (let v = y - reach; v <= y + reach; v++) for (let u = x - reach; u <= x + reach; u++) for (let c = 0; c < 3; c++) of[c].push(p.data[(v * p.width + u) * 4 + c]);
  return of.map((c) => c.sort((a, b) => a - b)[c.length >> 1]);
}
