import { PNG } from "pngjs";
/** Share of pixels (0 to 1) that clearly differ, ignoring the text cursor and other tiny changes. */
export function difference(a: Buffer, b: Buffer, tolerance = 24) {
  const x = PNG.sync.read(a), y = PNG.sync.read(b);
  if (x.width !== y.width || x.height !== y.height) return 1;
  let n = 0;
  for (let i = 0; i < x.data.length; i += 4)
    if (Math.max(Math.abs(x.data[i] - y.data[i]), Math.abs(x.data[i + 1] - y.data[i + 1]), Math.abs(x.data[i + 2] - y.data[i + 2])) > tolerance) n++;
  return n / (x.width * x.height);
}
