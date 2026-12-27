import { part } from "./live/compare";
import { Photo } from "./photo/Photo";
import type { Signs } from "./photo/signs";
import { Load } from "./player/Load";
import { picture } from "./player/pictures";
import { start } from "./start";

/** The small pictures by which the page recognises what the real program shows. */
const signs = async (): Promise<Signs> => {
  const [closed, hair, undo] = await Promise.all(["closed", "hair", "undo"].map(picture)), h = undo.height / 3; // three coarse photos, one under the other
  return { closed, hair, steps: [0, 1, 2].map((i) => part(undo, { x: 0, y: i * h, w: undo.width, h })) };
};
start(<Load name="old-photo" also={signs}>{(film, signs) => <Photo film={film} signs={signs} />}</Load>);
