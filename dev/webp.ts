// The film's pictures, on this Mac. They keep every dot exactly. Needs WebP's own programs (brew install webp).
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { PNG } from "pngjs";
import type { Pixels } from "../src/live/compare";
import type { Signs } from "../src/photo/signs";
/** Red, green, blue, see-through: four bytes a dot. */
export async function unpack(webp: Uint8Array) {
  const pam = await new Promise<Buffer>((done, no) => { const p = execFile("dwebp", ["-quiet", "-pam", "-o", "-", "--", "-"], { encoding: "buffer", maxBuffer: 1 << 24 }, (e, out) => (e ? no(new Error("dwebp could not read a picture")) : done(out))); p.stdin!.on("error", () => {}); p.stdin!.end(webp); }); // the unit tests have no Bun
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
/** The same, for a film that visitors see now. */
export const filmed = async (name = "old-photo") => { const at = `${import.meta.dirname}/../public/film/${name}`; return lastPicture(JSON.parse(await readFile(`${at}.json`, "utf8")), await readFile(`${at}.bin`)); };
