// Pictures of what the real program showed, recorded while filming.
import { file } from "../live/line";
import type { Pixels } from "../live/compare";

type Picture = Pixels & { image: ImageBitmap };
const loaded = new Map<string, Promise<Picture>>();
export const picture = (name: string) => { if (!loaded.has(name)) loaded.set(name, load(name).catch((e) => { loaded.delete(name); throw e; })); return loaded.get(name)!; };
const load = async (name: string): Promise<Picture> => {
  const image = await createImageBitmap(await file(`/film/${name}.webp`, "image/webp"), { colorSpaceConversion: "none" });
  const c = document.createElement("canvas"); c.width = image.width; c.height = image.height;
  const pen = c.getContext("2d")!; pen.drawImage(image, 0, 0);
  return Object.assign(pen.getImageData(0, 0, c.width, c.height), { image });
};
