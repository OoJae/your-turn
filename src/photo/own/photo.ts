// The visitor's own photo, in their browser. A small copy goes to the computer. At the end the browser repeats GIMP's change of colours on the
// photo in its full size, so nobody gets back less than they gave.
import type { Pixels } from "../../live/compare";

export const SMALL = 1280; // the longest side of the copy that GIMP gets, in dots
const LARGEST = { phone: 16_000_000, computer: 64_000_000 }; // dots. Some phones can't hold a larger picture.
export type Photo = { name: string; file: Blob; wide: number; high: number; small: Uint8Array<ArrayBuffer>; pixels: Pixels; url: string; white: number };
/** `of`: the photo as it was. `link`: where the page keeps the file that the visitor takes along. `full`: the result in the photo's own size. Missing if the visitor did more in GIMP than change the colours, because the browser can't repeat that. */
export type Saved = { of: Photo; name: string; before: string; after: string; link: string; gimp: Blob; wide: number; high: number; full?: Blob };

async function open(file: Blob) {
  const image = new Image(), url = URL.createObjectURL(file); image.src = url;
  try { await image.decode(); } finally { URL.revokeObjectURL(url); }
  if (!image.naturalWidth || !image.naturalHeight) throw new Error("there is no picture in it");
  return image; // upright, however the camera was held
}
function draw(image: HTMLImageElement, scale: number) {
  const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  pen.fillStyle = "#fff"; pen.fillRect(0, 0, canvas.width, canvas.height); pen.imageSmoothingQuality = "high"; pen.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { canvas, pen };
}
const jpeg = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("no picture came out"))), "image/jpeg", quality));

/** Makes the small copy. It is a new picture, so the place and the time that a camera writes into its files stay behind. */
export async function prepare(file: Blob, name: string): Promise<Photo> {
  const image = await open(file), wide = image.naturalWidth, high = image.naturalHeight, small = await jpeg(draw(image, Math.min(1, SMALL / Math.max(wide, high))).canvas, 0.9);
  const { canvas, pen } = draw(await open(small), 1), pixels = pen.getImageData(0, 0, canvas.width, canvas.height); // as GIMP gets to see it: a JPEG's colours are a little off, and in a yellow photo the blue that is off is stretched the most
  return { name: name.replace(/\.\w+$/, ""), file, wide, high, small: new Uint8Array(await small.arrayBuffer()), pixels, url: URL.createObjectURL(small), white: brightest(pixels) };
}

const LIGHT = Array.from({ length: 256 }, (_, v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4)); // how much light a value stands for, 0 to 1
/** Where the white triangle belongs: how bright the photo's brightest dots are, from 0 to 1. One dot in 200 may be brighter, a reflection for example. */
export function brightest({ data }: Pixels) {
  const n = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) { const r = LIGHT[data[i]], g = LIGHT[data[i + 1]], b = LIGHT[data[i + 2]]; n[Math.min(255, Math.floor(128 * (Math.max(r, g, b) + 0.2225 * r + 0.7169 * g + 0.0606 * b)))]++; }
  let v = 255; for (let seen = n[v]; v > 0 && seen < data.length / 800; seen += n[v]) v--;
  return Math.max(0.2, (v + 1) / 256);
}

/** What GIMP did to each red, green and blue, as 3 x 256 numbers. Nothing, if more happened than a change of colours: then some small square of the photo doesn't fit. */
export function learn(before: Pixels, after: Pixels) {
  if (before.width !== after.width || before.height !== after.height) return;
  const sum = new Float64Array(768), n = new Float64Array(768), curve = new Uint8ClampedArray(768), a = before.data, b = after.data;
  for (let i = 0; i < a.length; i += 4) for (let c = 0; c < 3; c++) { const k = 256 * c + a[i + c]; sum[k] += b[i + c]; n[k]++; }
  for (let c = 0; c < 3; c++) for (let v = 0; v < 256; v++) for (let reach = 0, s = 0, m = 0; m < 60 && reach < 256; reach++) { // a rare value learns from its neighbours
    for (const u of reach ? [v - reach, v + reach] : [v]) if (u >= 0 && u < 256) { s += sum[256 * c + u]; m += n[256 * c + u]; }
    if (m) curve[256 * c + v] = s / m;
  }
  // How much GIMP stretched each shade. In a faded photo the darkest blues get five times as far apart, and so does every small difference in how GIMP and the browser open the same file.
  const steep = Float32Array.from(curve, (_, k) => { const v = k % 256, lo = Math.max(0, v - 2), hi = Math.min(255, v + 2); return Math.max(1, Math.abs(curve[k - v + hi] - curve[k - v + lo]) / (hi - lo)); });
  const { width: w, height: h } = before, off = (i: number, c: number) => b[i + c] - curve[256 * c + a[i + c]], stretch = (i: number, c: number) => steep[256 * c + a[i + c]];
  for (const y of squares(h)) for (const x of squares(w)) for (let c = 0; c < 3; c++) {
    let all = 0, may = 0; for (let v = y; v < Math.min(h, y + SQUARE); v++) for (let u = x; u < Math.min(w, x + SQUARE); u++) { const i = (v * w + u) * 4; all += off(i, c); may += OFF * stretch(i, c); }
    if (Math.abs(all) > may) return;
  }
  // A speck of dust that the visitor painted away is too small for a square to notice.
  const odd = new Set<number>(); for (let k = 0; k < w * h; k++) if ([0, 1, 2].some((c) => Math.abs(off(4 * k, c)) > FAR * (1.7 + stretch(4 * k, c)))) odd.add(k);
  for (const from of odd) {
    const speck = [from]; odd.delete(from);
    for (const k of speck) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if ((k % w) + u >= 0 && (k % w) + u < w && odd.delete(k + v * w + u)) speck.push(k + v * w + u);
    if (speck.length >= SPECK) return;
  }
  return curve;
}
// Measured on seven photos from a real GIMP that nobody had painted on, in steps of 255 before the stretch. Both limits are twice as far as the worst of them.
const SQUARE = 16, OFF = 4; // no square was off by more than 2.1 on average
const FAR = 12, SPECK = 4; // no dot was off by more than 6 * (1.7 + stretch). And how many of them side by side are no accident any more.
/** Where the squares begin. The last one reaches the edge. */
const squares = (long: number) => [...Array.from({ length: Math.ceil(long / SQUARE) - 1 }, (_, i) => i * SQUARE), Math.max(0, long - SQUARE)];

/** Reads the photo that came back, and looks at whether the browser can do the same in full size. */
export async function finished(photo: Photo, body: Uint8Array<ArrayBuffer>): Promise<Saved & { curve?: Uint8ClampedArray }> {
  const gimp = new Blob([body], { type: "image/jpeg" }), { canvas, pen } = draw(await open(gimp), 1);
  const larger = photo.wide * photo.high > canvas.width * canvas.height, curve = larger ? learn(photo.pixels, pen.getImageData(0, 0, canvas.width, canvas.height)) : undefined; // a small photo comes back as GIMP saved it
  const after = URL.createObjectURL(gimp);
  return { of: photo, name: `${photo.name}-brought-back.jpg`, before: photo.url, after, link: after, gimp, wide: canvas.width, high: canvas.height, curve };
}
/** The photo in its own size, with GIMP's change of colours. If that is too much for this device, a smaller one. */
export async function fullSize({ file, wide, high }: Photo, curve: Uint8ClampedArray, phone: boolean) {
  const image = await open(file), scale = (most: number) => Math.min(1, Math.sqrt(most / (wide * high)));
  const small = () => changed(image, scale(LARGEST.phone), curve);
  return phone ? small() : changed(image, scale(LARGEST.computer), curve).catch(small);
}
/** Done in strips, with pauses, so that the page doesn't freeze. */
async function changed(image: HTMLImageElement, scale: number, curve: Uint8ClampedArray) {
  const { canvas, pen } = draw(image, scale);
  for (let y = 0; y < canvas.height; y += 256) {
    const strip = pen.getImageData(0, y, canvas.width, Math.min(256, canvas.height - y)), d = strip.data; if (!d[3]) throw new Error("the picture is too large for this browser"); // it stays empty then
    for (let i = 0; i < d.length; i += 4) { d[i] = curve[d[i]]; d[i + 1] = curve[256 + d[i + 1]]; d[i + 2] = curve[512 + d[i + 2]]; }
    pen.putImageData(strip, 0, y); await new Promise((r) => setTimeout(r));
  }
  return { full: await jpeg(canvas, 0.93), wide: canvas.width, high: canvas.height };
}
