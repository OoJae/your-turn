// The film's pictures, on this Mac. They keep every dot exactly. Needs WebP's own programs (brew install webp).
import { PNG } from "pngjs";
import type { Pixels } from "../src/live/compare";
import type { Signs } from "../src/player/signs";
/** Red, green, blue, see-through: four bytes a dot. */
export async function unpack(webp: Uint8Array) {
  const p = Bun.spawn(["dwebp", "-quiet", "-pam", "-o", "-", "--", "-"], { stdin: webp }), pam = Buffer.from(await new Response(p.stdout).arrayBuffer());
  if (await p.exited) throw new Error("dwebp could not read a picture");
  return pam.subarray(pam.indexOf("ENDHDR\n") + 7);
}
export async function pack(png: Uint8Array, file: string) {
  const p = Bun.spawn(["cwebp", "-quiet", "-lossless", "-o", file, "--", "-"], { stdin: png });
  if (await p.exited) throw new Error(`cwebp could not make ${file}`);
}
/** Three tiny pictures for the page. The coarse photos of the steps go into one, one under the other. */
export async function packSigns({ closed, hair, steps }: Signs, folder: string) {
  const undo = { width: steps[0].width, height: steps[0].height * steps.length, data: Buffer.concat(steps.map((s) => Buffer.from(s.data))) };
  for (const [name, p] of Object.entries<Pixels | typeof undo>({ closed, hair, undo })) await pack(PNG.sync.write(Object.assign(new PNG(p), { data: Buffer.from(p.data) })), `${folder}/${name}.webp`);
}
export type Script = { width: number; height: number; stages: { pictures: [at: number, x: number, y: number, w: number, h: number, from: number, length: number][] }[] };
/** The film's last picture, put together the way the page does it. A visitor's computer starts from exactly there. */
export async function lastPicture({ width, height, stages }: Script, data: Uint8Array) {
  const screen = Buffer.alloc(width * height * 4), jobs = stages.flatMap((s) => s.pictures), dots: Buffer[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { for (let i; (i = next++) < jobs.length;) dots[i] = await unpack(data.subarray(jobs[i][5], jobs[i][5] + jobs[i][6])); }));
  for (const [i, [, x, y, w, h]] of jobs.entries()) for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    const k = (v * w + u) * 4;
    if (dots[i][k + 3]) dots[i].copy(screen, ((y + v) * width + x + u) * 4, k, k + 4);
  }
  return screen;
}
const F = `${import.meta.dir}/../public/film/old-photo`;
/** The same, for the film that visitors see now. */
export const filmed = async () => lastPicture(await Bun.file(`${F}.json`).json(), await Bun.file(`${F}.bin`).bytes());
