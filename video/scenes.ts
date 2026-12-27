// What the visitors in the demo video do. Every scene is one real visit, in one take: bun video/scenes.ts <scene>
import { APART, UNDO } from "../lessons/guest-list";
import { JACKET, LEVELS, OK, SAIL, UNDONE, type Spot } from "../lessons/old-photo";
import { DOWN, HOLD, LET_GO } from "../lessons/poster";
import { LENT } from "../src/friend/words";
import { mixed } from "../src/list/coach";
import { DONE, reply } from "../src/photo/coach";
import { BEHIND, PULL, SAVED, THERE, WORD, YOURS } from "../src/poster/coach";
import { Camera, PAGE, studio, wait } from "./record";

type Room = Awaited<ReturnType<typeof studio>>["room"];
const BAR: Spot = [LEVELS.x + 200, LEVELS.y + 13];
/** Opens a lesson with the sound on, and goes to the visitor's turn. */
async function enter(cam: Camera, path = "", film = false) {
  await cam.page.goto(PAGE + path); await cam.button("Sound: hear the teacher", 50); await cam.roll(); if (film) return void (await cam.glide([1268, 560], 500));
  await cam.button("Skip to my turn", 300); await cam.hears("Your turn", 90_000); cam.mark("turn");
  await cam.glide([1268, 560], 500);
}
const scenes: Record<string, (room: Room) => Promise<void>> = {
  /** The teacher's part, without any visitor. It ends before a computer is asked for. */
  film: async (room) => { const cam = await Camera.open(await room(), "film"); await enter(cam, "", true); await cam.hears("Now the pink"); await cam.listens(); await cam.cut(); },
  photo: async (room) => {
    const cam = await Camera.open(await room(), "photo"); await enter(cam); await cam.listens(); await wait(300);
    await cam.click(SAIL, 1100); cam.mark("sail"); await cam.hears(DONE); await cam.listens(); await wait(500);
    await cam.click(JACKET, 800); cam.mark("jacket"); await cam.hears(reply("green", "boat")); await cam.listens(); await wait(300);
    await cam.click(SAIL, 700); cam.mark("sail again"); await wait(1500); await cam.drag(BAR, [BAR[0] - 250, BAR[1] + 60], 1500); cam.mark("dragged"); await cam.listens(); await wait(300);
    await cam.drag([BAR[0] - 250, BAR[1] + 60], BAR, 900); await wait(600);
    await cam.click(OK, 700); cam.mark("ok"); await cam.hears("Kept."); await cam.listens(); await wait(300);
    await cam.over("Hold to undo", 700); await cam.page.mouse.down(); cam.mark("hold"); await cam.hears(UNDONE.at(-1)!); await cam.listens(); await cam.page.mouse.up(); cam.mark("let go");
    await cam.hears("One click, and all that pink"); await cam.listens(); await wait(500); cam.mark("menu"); await cam.click([180, 41], 700).catch(() => {}); await wait(1200); await cam.cut();
  },
  list: async (room) => {
    const cam = await Camera.open(await room(), "list"); await enter(cam, "list"); await cam.listens(); await wait(200);
    await cam.click(APART, 1000); cam.mark("apart"); await cam.hears(mixed()); await cam.listens(); await wait(400);
    await cam.hears("Quick, undo it"); await cam.listens(); await cam.click(UNDO, 800); cam.mark("undo"); await cam.hears("Everything is back").catch(() => {}); await wait(2500); await cam.cut();
  },
  poster: async (room) => {
    const cam = await Camera.open(await room(), "poster"); await enter(cam, "poster"); await cam.listens(); await wait(200);
    await cam.click(DOWN, 1000); cam.mark("down"); await cam.hears(BEHIND); await cam.listens(); await cam.hears(PULL); await cam.listens(); await cam.drag(HOLD, LET_GO, 1300); cam.mark("pulled"); await cam.hears(THERE); await cam.listens(); await wait(200);
    await cam.button("Put my own word there"); await cam.hears(WORD); cam.mark("word"); await wait(500); for (const c of process.env.WORD ?? "YOUR TURN") { await cam.page.keyboard.type(c); await wait(120); } await wait(500);
    await cam.button("Put it there"); cam.mark("sent"); await cam.hears(YOURS); await cam.listens(); await cam.drag(HOLD, [HOLD[0] + Number(process.env.BY ?? 20), HOLD[1] + Number(process.env.UP ?? 0)], 900); await wait(1200);
    await cam.button("Keep this poster"); await cam.hears(SAVED); cam.mark("saved"); await cam.listens(); const [file] = await Promise.all([cam.page.waitForEvent("download"), cam.page.getByText("Download my poster").click()]); await file.saveAs(`${import.meta.dirname}/takes/my-poster.jpg`); await wait(500); await cam.cut();
  },
  /** What helps whoever is stuck, and what everybody else clicked. */
  stuck: async (room) => {
    const cam = await Camera.open(await room(), "stuck"); await enter(cam); await cam.listens(); await cam.button("I’m stuck"); cam.mark("stuck"); await cam.page.locator(".noted").waitFor(); cam.mark("noted"); await cam.listens(); await wait(2500);
    await cam.click(SAIL, 900); cam.mark("sail"); await cam.hears(DONE); await cam.listens(); await cam.click(OK, 700); await cam.hears("Kept."); await cam.listens(); await cam.over("Hold to undo"); await cam.page.mouse.down(); await cam.hears(UNDONE.at(-1)!); await cam.listens(); await cam.page.mouse.up(); await cam.hears("One click, and all that pink"); await cam.listens();
    await cam.button(/See everyone/); cam.mark("sea"); await wait(6000); await cam.cut();
  },
  /** Two cameras: the visitor's laptop, and the phone of the friend who shows them where to click. */
  friend: async (room) => {
    const cam = await Camera.open(await room(), "friend"); await enter(cam); await cam.button("Ask a friend"); await cam.page.locator(".invite input").waitFor(); cam.mark("invited"); const link = await cam.page.locator(".invite input").inputValue();
    const pal = await Camera.open(await room(true), "phone", true); await pal.page.goto(link); await pal.roll(); await cam.page.locator(".with", { hasText: "Your friend is here" }).waitFor(); cam.mark("here"); await wait(1500);
    const field = pal.page.locator("form input"); await field.fill("Ade"); await field.press("Enter"); await pal.page.getByLabel(/Say something/).waitFor(); await wait(900);
    const hand = async (from: Spot, to: Spot, ms: number) => { const at = async (s: Spot) => pal.place(s), a = await at(from), b = await at(to); await pal.page.mouse.move(...a); for (let i = 1; i <= ms / 25; i++) { const k = i / (ms / 25), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; await pal.page.mouse.move(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e); await wait(25); } };
    await hand([480, 520], SAIL, 1500); pal.mark("points"); cam.mark("points"); await field.tap(); await field.pressSequentially("This big one here", { delay: 45 }); await field.press("Enter"); pal.mark("wrote"); cam.mark("wrote"); await wait(2200);
    await cam.click(SAIL, 1200); cam.mark("sail"); await cam.hears(DONE); await cam.listens(); await wait(700); await pal.cut(); await cam.cut(); void LENT;
  },
};
const { browser, room } = await studio(), name = process.argv[2];
try { await scenes[name](room); } finally { await browser.close(); }
process.exit();
