// Makes the pictures that a chat shows under a link to the lessons: public/card.jpg, card-list.jpg, card-poster.jpg, and one for every lesson of the shelf. Run it again after a new film: bun dev/card.ts
// For the photo: one half as the teacher leaves it, the other as the real program made it with one click. For the guest list: the party, and the question that can ruin it. For the sail: the poster, and the pile that it is made of. For all others: the film's last picture, and the hand where the visitor has to press.
import { PNG } from "pngjs";
import { chromium } from "playwright-core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BOX, NEAR, TOGETHER } from "../lessons/guest-list";
import { PHOTO, SAIL } from "../lessons/old-photo";
import { DOWN } from "../lessons/poster";
import { WRAPS } from "../lessons/picture";
import type { Spot } from "../lessons/kit";
import { KITS } from "../lessons/shelf";
import { Party } from "../src/list/Cards";
import { filmed, unpack } from "./webp";

const root = `${import.meta.dir}/..`, W = 1280, EDGE = 3; // GIMP draws a dashed line around the photo
type Place = { x: number; y: number; w: number; h: number };
const photo: Place = { x: PHOTO.x + EDGE, y: PHOTO.y + EDGE, w: PHOTO.w - 2 * EDGE, h: PHOTO.h - 2 * EDGE };
const cut = (screen: Buffer, { x, y, w, h }: Place) => {
  const out = new PNG({ width: w, height: h });
  for (let v = 0; v < h; v++) screen.copy(out.data, v * w * 4, ((y + v) * W + x) * 4, ((y + v) * W + x + w) * 4);
  for (let i = 3; i < out.data.length; i += 4) out.data[i] = 255;
  return `data:image/png;base64,${PNG.sync.write(out).toString("base64")}`;
};
const font = async (path: string) => `data:font/woff2;base64,${Buffer.from(await Bun.file(`${root}/node_modules/${path}`).bytes()).toString("base64")}`;
const caprasimo = await font("@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2"), jost = await font("@fontsource-variable/jost/files/jost-latin-wght-normal.woff2");
const before = cut(await filmed(), photo), after = cut(await unpack(await Bun.file(`${root}/public/film/after-sail.webp`).bytes()), photo), question = cut(await filmed("guest-list"), BOX);
const PILE: Place = { x: 870, y: 366, w: 250, h: 142 }, ARROWS: Place = { x: 870, y: 622, w: 250, h: 32 }, front = await filmed("sail-poster"), poster = `data:image/jpeg;base64,${Buffer.from(await Bun.file(`${root}/public/film/poster.jpg`).bytes()).toString("base64")}`;
const HAND = (await Bun.file(`${root}/src/player/Frame.tsx`).text()).match(/<svg viewBox="0 0 64 84">.*<\/svg>/)![0].replace("className", "class");

const page = (words: string, picture: string, hand: string) => `<style>
  @font-face { font-family: Caprasimo; src: url(${caprasimo}); }
  @font-face { font-family: Jost; font-weight: 100 900; src: url(${jost}); }
  * { margin: 0; box-sizing: border-box; } body { width: 1200px; height: 630px; position: relative; overflow: hidden; background: linear-gradient(#e79a2d 0 33.3%, #d4501a 0 66.6%, #8e2f14 0) center / 100% 150px no-repeat #f5e9cb; color: #2e1a10; font: 500 34px/1.3 Jost; }
  h1 { position: absolute; left: 56px; top: 62px; font: 400 92px/.95 Caprasimo; color: #d4501a; } p { position: absolute; left: 60px; bottom: 58px; width: 290px; }
  .gate { position: absolute; right: 56px; top: 74px; width: 756px; height: 482px; border-radius: 26px; overflow: hidden; background: #2e1a10; box-shadow: 0 0 0 14px #2e1a10; }
  .gate img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; } .gate img + img { clip-path: inset(0 0 0 50%); } i { position: absolute; left: calc(50% - 3px); top: 0; width: 6px; height: 100%; background: #f5e9cb; }
  .hand { position: absolute; width: 92px; ${hand} } .hand svg { overflow: visible; filter: drop-shadow(0 5px 4px #0008); } .hand path { fill: #fff6df; stroke: #2e1a10; stroke-width: 3; stroke-linejoin: round; } .hand .cuff { fill: #d4501a; }
  .gate svg.party { position: absolute; left: -50px; top: 0; height: 100%; } .party text { text-anchor: middle; font: 400 29px Caprasimo; fill: #2e1a10; } .party .nuts { font-size: 34px; fill: #fff; } .party .zoe > circle:first-child { stroke: #c9211e; stroke-width: 9; }
  .gate img.question { left: 128px; top: 160px; width: 500px; height: auto; border-radius: 8px; box-shadow: 0 10px 30px #0009; }
  .gate .pile { position: absolute; right: 34px; bottom: 84px; width: 300px; border-radius: 10px; overflow: hidden; box-shadow: 0 10px 30px #0009; } .gate .pile img { position: static; display: block; width: 100%; height: auto; clip-path: none; }
</style><h1>Your<br>Turn</h1><p>${words}</p><div class="gate">${picture}<div class="hand">${HAND}</div></div>`;
/** What the picture shows of the screen, where the hand points, and what stands beside it. */
const SHELF: Record<string, { from: Place; hand: Spot; words: string }> = {
  cards: { from: { x: 225, y: 128, w: 700, h: 446 }, hand: [634, 149], words: "One button, and nobody types a name." },
  contents: { from: { x: 0, y: 92, w: 840, h: 535 }, hand: [120, 312], words: "One chapter is missing. Who tells the contents page?" },
  hiss: { from: { x: 150, y: 116, w: 740, h: 472 }, hand: [268, 440], words: "Grandma, a tape, and a great deal of hiss." },
  money: { from: { x: 280, y: 164, w: 700, h: 446 }, hand: [811, 292], words: "Sixty payments, and nobody knows what for." },
  sign: { from: { x: 34, y: 134, w: 700, h: 446 }, hand: [408, 470], words: "One click, and the paper is gone." },
  slides: { from: { x: 194, y: 100, w: 840, h: 536 }, hand: [513, 375], words: "One colour changes all twelve slides." },
  secret: { from: { x: 215, y: 134, w: 800, h: 510 }, hand: [600, 494], words: "Is it safe to send this to everybody?" },
  birthday: { from: { x: 440, y: 76, w: 840, h: 536 }, hand: [900, 380], words: "One of these lines finds the twins." },
  picture: { from: { x: 50, y: 90, w: 985, h: 628 }, hand: WRAPS[2], words: "Why did the picture tear my words apart?" },
};
const shelf = await Promise.all(KITS.map(async ({ id }) => { const { from, hand, words } = SHELF[id]; return [`card-${id}`, page(words, `<img src="${cut(await filmed(id), from)}">`, `width: 78px; left: ${((hand[0] - from.x) / from.w) * 756 - 25}px; top: ${((hand[1] + 8 - from.y) / from.h) * 482}px;`)] as const; }));
const cards = {
  ...Object.fromEntries(shelf),
  "card": page("A how-to video you can click inside.", `<img src="${before}"><img src="${after}"><i></i>`, `left: ${((SAIL[0] - photo.x) / photo.w) * 100}%; top: ${((SAIL[1] - photo.y) / photo.h) * 100}%;`),
  "card-list": page("One of these buttons ruins a party.", `${renderToStaticMarkup(createElement(Party))}<img class="question" src="${question}">`, `width: 78px; left: ${128 + ((NEAR.between - BOX.x) / BOX.w) * 500 - 25}px; top: ${160 + ((TOGETHER[1] + 4 - BOX.y) / BOX.w) * 500}px;`),
  "card-poster": page("How does a word get behind a sail?", `<img src="${poster}"><div class="pile"><img src="${cut(front, PILE)}"><img src="${cut(front, ARROWS)}"></div>`, `width: 72px; right: ${34 + 300 - ((DOWN[0] - ARROWS.x) / ARROWS.w) * 300 - 48}px; bottom: ${84 - 86}px;`),
};

const browser = await chromium.launch({ channel: "chrome" }), tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [name, html] of Object.entries(cards)) { await tab.setContent(html); await tab.evaluate(() => document.fonts.ready); await tab.screenshot({ path: `${root}/public/${name}.jpg`, type: "jpeg", quality: 88 }); }
await browser.close();
