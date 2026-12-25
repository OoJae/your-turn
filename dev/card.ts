// Makes the picture that a chat shows under a link to the page: public/card.jpg. Run it again after a new film: bun dev/card.ts
// One half of the photo as the teacher leaves it, the other as the real program made it with one click.
import { PNG } from "pngjs";
import { chromium } from "playwright-core";
import { PHOTO, SAIL } from "../lessons/old-photo";
import { filmed, unpack } from "./webp";

const root = `${import.meta.dir}/..`, W = 1280, EDGE = 3; // GIMP draws a dashed line around the photo
const { x, y, w, h } = { x: PHOTO.x + EDGE, y: PHOTO.y + EDGE, w: PHOTO.w - 2 * EDGE, h: PHOTO.h - 2 * EDGE };
const cut = (screen: Buffer) => {
  const out = new PNG({ width: w, height: h });
  for (let v = 0; v < h; v++) screen.copy(out.data, v * w * 4, ((y + v) * W + x) * 4, ((y + v) * W + x + w) * 4);
  for (let i = 3; i < out.data.length; i += 4) out.data[i] = 255;
  return `data:image/png;base64,${PNG.sync.write(out).toString("base64")}`;
};
const font = async (path: string) => `data:font/woff2;base64,${Buffer.from(await Bun.file(`${root}/node_modules/${path}`).bytes()).toString("base64")}`;
const before = cut(await filmed()), after = cut(await unpack(await Bun.file(`${root}/public/film/after-sail.webp`).bytes()));
const hand = (await Bun.file(`${root}/src/player/Player.tsx`).text()).match(/<svg viewBox="0 0 64 84">.*<\/svg>/)![0].replace("className", "class");

const page = `<style>
  @font-face { font-family: Caprasimo; src: url(${await font("@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2")}); }
  @font-face { font-family: Jost; font-weight: 100 900; src: url(${await font("@fontsource-variable/jost/files/jost-latin-wght-normal.woff2")}); }
  * { margin: 0; box-sizing: border-box; } body { width: 1200px; height: 630px; position: relative; overflow: hidden; background: linear-gradient(#e79a2d 0 33.3%, #d4501a 0 66.6%, #8e2f14 0) center / 100% 150px no-repeat #f5e9cb; color: #2e1a10; font: 500 34px/1.3 Jost; }
  h1 { position: absolute; left: 56px; top: 62px; font: 400 92px/.95 Caprasimo; color: #d4501a; } p { position: absolute; left: 60px; bottom: 58px; width: 330px; }
  .gate { position: absolute; right: 56px; top: 74px; width: 756px; height: 482px; border-radius: 26px; overflow: hidden; background: #2e1a10; box-shadow: 0 0 0 14px #2e1a10; }
  .gate img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; } .gate img + img { clip-path: inset(0 0 0 50%); } i { position: absolute; left: calc(50% - 3px); top: 0; width: 6px; height: 100%; background: #f5e9cb; }
  .hand { position: absolute; width: 92px; left: ${((SAIL[0] - x) / w) * 100}%; top: ${((SAIL[1] - y) / h) * 100}%; } .hand svg { overflow: visible; filter: drop-shadow(0 5px 4px #0008); } .hand path { fill: #fff6df; stroke: #2e1a10; stroke-width: 3; stroke-linejoin: round; } .hand .cuff { fill: #d4501a; }
</style><h1>Your<br>Turn</h1><p>A how-to video you can click inside.</p><div class="gate"><img src="${before}"><img src="${after}"><i></i><div class="hand">${hand}</div></div>`;

const browser = await chromium.launch({ channel: "chrome" }), tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await tab.setContent(page); await tab.evaluate(() => document.fonts.ready);
await tab.screenshot({ path: `${root}/public/card.jpg`, type: "jpeg", quality: 88 });
await browser.close();
