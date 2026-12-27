// Builds the computer for a lesson that is a list of screens (lessons/shelf.ts): the program with the lesson's document open, saved while it runs.
// Usage: bun dev/kit-computer.ts us picture     Needs the shared image first: bun dev/image.ts us office. Costs about one cent.
import type { Step } from "../lessons/kit";
import { region } from "../spike/daytona";
import { freeze } from "../spike/freeze";
import { act } from "../spike/lesson";
import { files, open } from "./office";
import * as sound from "./sound";
import * as studio from "./studio";

/** `kind`: which part of LibreOffice, or gimp, or audacity. `steps`: the last touches before anybody may see it. */
const COMPUTERS: Record<string, { image: string; kind: string; file: string; steps: Step[] }> = {
  birthday: { image: "office", kind: "calc", file: "/lesson/birthdays.fods", steps: [["fill", "libreoffice-calc"], ["wait", 1.5], ["click", 700, 590], ["wait", 0.5], ["move", 1160, 560], ["wait", 1]] },
  cards: { image: "base", kind: "writer", file: "/lesson/cards.fodt", steps: [["fill", "libreoffice-writer"], ["wait", 1.5], ["move", 1130, 500], ["wait", 1]] },
  contents: { image: "office", kind: "writer", file: "/lesson/manual.fodt", steps: [["fill", "libreoffice-writer"], ["wait", 1.5], ["key", "ctrl+Home"], ["wait", 0.5], ["move", 1160, 560], ["wait", 1]] },
  hiss: { image: "audacity", kind: "audacity", file: "/lesson/tape.wav", steps: [["move", 1160, 560], ["wait", 1]] },
  money: { image: "office", kind: "calc", file: "/lesson/december.fods", steps: [["fill", "libreoffice-calc"], ["wait", 1.5], ["move", 1160, 560], ["wait", 1]] },
  sign: { image: "gimp", kind: "gimp", file: "/lesson/form.xcf", steps: [["move", 1160, 680], ["wait", 1]] },
  slides: { image: "office", kind: "impress", file: "/lesson/reasons.fodp", steps: [["fill", "libreoffice-impress"], ["wait", 2], ["move", 700, 610], ["wait", 1]] },
  secret: { image: "office", kind: "draw", file: "/lesson/recipe.fodg", steps: [["fill", "libreoffice-draw"], ["wait", 1.5], ["move", 1160, 560], ["wait", 1]] },
  picture: { image: "office", kind: "writer", file: "/lesson/flyer.fodt", steps: [["fill", "libreoffice-writer"], ["wait", 1.5], ["key", "ctrl+F5"], ["wait", 1.5], ["click", 460, 590], ["wait", 0.5], ["move", 1160, 560], ["wait", 1]] },
};
const id = process.argv[3] ?? "", it = COMPUTERS[id]; if (!it) throw new Error(`say which lesson: ${Object.keys(COMPUTERS).join(", ")}`);
process.env.IMAGE ??= (await Bun.file(`${import.meta.dir}/../spike/results/image-${it.image}-${region}.json`).json()).image;
const room = it.kind === "gimp" ? studio : it.kind === "audacity" ? sound : undefined;
await freeze(`-${id}`, [], await (room ?? { files }).files(id), async (m) => { await (room ? room.open(m) : open(m, it.kind, it.file)); await act(m, ...it.steps); }, new RegExp(it.file.split("/").at(-1)!.replace(/\.\w+$/, "")));
