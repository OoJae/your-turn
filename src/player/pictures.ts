// Pictures of what the real program showed, recorded while filming.
import { file } from "../live/line";
import { part, type Pixels } from "../live/compare";
import type { Signs } from "./signs";

type Picture = Pixels & { image: ImageBitmap };
const loaded = new Map<string, Promise<Picture>>();
export const picture = (name: string) => { if (!loaded.has(name)) loaded.set(name, load(name).catch((e) => { loaded.delete(name); throw e; })); return loaded.get(name)!; };
const load = async (name: string): Promise<Picture> => {
  const image = await createImageBitmap(await file(`/film/${name}.webp`, "image/webp"), { colorSpaceConversion: "none" });
  const c = document.createElement("canvas"); c.width = image.width; c.height = image.height;
  const pen = c.getContext("2d")!; pen.drawImage(image, 0, 0);
  return Object.assign(pen.getImageData(0, 0, c.width, c.height), { image });
};
export const signsOf = async (): Promise<Signs> => {
  const [closed, hair, undo] = await Promise.all(["closed", "hair", "undo"].map(picture)), h = undo.height / 3; // three coarse photos, one under the other
  return { closed, hair, steps: [0, 1, 2].map((i) => part(undo, { x: 0, y: i * h, w: undo.width, h })) };
};
