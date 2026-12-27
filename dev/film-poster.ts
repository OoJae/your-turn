// Films the lesson "Put a word behind a sail" (dev/roll.ts), then plays three visitors, to record what each arrow really does, and to see that the page reads the pile right.
// Usage: bun dev/film-poster.ts us     Costs about three cents of free credit.
import { DOWN, HOLD, LET_GO, STAGES, TITLE, UP, type Step } from "../lessons/poster";
import { desktopReady, remove, restore, screenshot, sleep, type Machine } from "../spike/daytona";
import { act } from "../spike/lesson";
import { viewAddress } from "../spike/view";
import { difference, SAME, type Pixels } from "../src/live/compare";
import { Darkroom } from "../src/photo/own/darkroom";
import { learn, read, READABLE, type Pile } from "../src/poster/read";
import { out, pixels, release, results, roll, sure, tests } from "./roll";
import { pack } from "./webp";

/** Something for the darkroom of this computer. A bad line gets two more tries, as on the page. */
async function inside(m: Machine, what: object) {
  for (let tries = 1; ; tries++) { const room = new Darkroom(await viewAddress(m)); try { return await room.job(what); } catch (e) { if (tries > 2) throw e; console.log(`once more: ${(e as Error).message}`); await sleep(1500); } finally { room.close(); } }
}
const film = await roll("-poster", "sail-poster", STAGES, (m) => inside(m, { do: "keep" })), known = learn(film.last), files: [name: string, picture: Buffer][] = [];
const away: Step[] = [["move", 640, 690], ["wait", 0.8]], press = (at: readonly [number, number]): Step[] => [["click", ...at], ["wait", 1]], pull = (by: number, down = 0): Step[] => [["drag", ...HOLD, HOLD[0] + by, HOLD[1] + down], ["wait", 1]];
function check(name: string, p: Pixels, want: Partial<Pile>, readable?: boolean) {
  const is = read(p, known); console.log(name, JSON.stringify({ ...is, share: Number(is.share.toFixed(2)) }));
  sure(Object.entries(want).every(([k, v]) => is[k as keyof Pile] === v) && (readable === undefined || is.share >= READABLE === readable), `${name} should be ${JSON.stringify({ ...want, readable })}`);
}
check("film", film.last, { state: "front", held: "word", still: true }, true);

let poster: Uint8Array | undefined;
async function visitor(play: (look: (name: string, ...steps: Step[]) => Promise<Pixels>, job: (what: object) => ReturnType<typeof inside>) => Promise<void>) {
  const v = await restore(film.snapshot, 300);
  try { await desktopReady(v); await play(async (name, ...steps) => { await act(v, ...steps, ...away); const picture = await screenshot(v); files.push([name, picture]); if (process.env.SHOTS) await Bun.write(`${process.env.SHOTS}/${name}.png`, picture); return pixels(picture); }, (what) => inside(v, what)); } finally { await remove(v); }
}
const took = (name: string, { took }: { took?: number }) => console.log(`${name}: ${took} s in the computer`);
await Promise.all([
  visitor(async (look, job) => { // straight through, and then with a word of their own
    check("behind", await look("behind", ...press(DOWN)), { state: "behind", held: "word", still: true }, false);
    check("pulled", await look("pulled", ...pull(LET_GO[0] - HOLD[0])), { state: "behind", held: "word", still: true }, true);
    check("under", await look("under", ...press(DOWN)), { state: "under", held: "word", still: true, share: 0 });
    check("raised", await look("raised", ...press(UP)), { state: "behind", still: true }, true);
    check("front", await look("front", ...press(UP)), { state: "front", still: true }, true);
    took("again", await job({ do: "again" })); const again = await look("again"), differs = difference(again, film.last); console.log(`after "again" ${(differs * 100).toFixed(3)}% of the dots differ from the film`); check("again", again, { state: "front", held: "word", still: true }, true); sure(differs < 10 * SAME, "the pile comes back otherwise");
    took("word", await job({ do: "word", text: "LAGOS" })); check("own", await look("own"), { state: "behind", held: "word", still: true });
    check("own-pulled", await look("own-pulled", ...pull(40, 20)), { state: "behind", still: true });
    const { body, ...rest } = await job({ do: "save" }); took("save", rest); await Bun.write(`${results}/own-poster.jpg`, body!); sure(body!.length > 200_000 && body!.length < 1_500_000, `a poster of ${body!.length} bytes`);
  }),
  visitor(async (look, job) => { // two clicks at once, too little, too far, and the wrong layer
    check("twice", await look("twice", ["click", ...DOWN], ["wait", 0.15], ...press(DOWN)), { state: "under", still: true });
    check("once back", await look("back", ...press(UP)), { state: "behind", still: true }, false);
    check("a little", await look("little", ...pull(50)), { state: "behind", still: true, edge: false }, false);
    check("too far", await look("far", ...pull(270)), { state: "behind", still: true, edge: true }, false);
    check("low", await look("low", ...pull(-150, 170)), { state: "behind", still: true });
    check("the sail in hand", await look("sail", ["click", 1000, 389], ["wait", 0.6]), { state: "behind", held: "sail", still: true });
    check("the sail pulled", await look("sail-pulled", ...pull(-90)), { state: "behind", held: "sail", still: false });
    check("a layer dragged out of the list", await look("copied", ["drag", 1000, 389, 330, 330], ["wait", 1]), { state: "unclear" }); // GIMP keeps two tiny windows after that
    took("again", await job({ do: "again" })); check("again", await look("again2"), { state: "front", held: "word", still: true }, true);
    took("word", await job({ do: "word", text: "Ọlámidé" })); check("other letters", await look("letters"), { state: "behind", held: "word", still: true });
  }),
  visitor(async (look, job) => { // the poster for the title card, with the sail in front of a bit of the year
    await look("card", ...press(DOWN), ...pull(138)); poster = (await job({ do: "save" })).body;
    check("the photo in hand", await look("photo", ["click", 1000, 483], ["wait", 0.6]), { state: "behind", held: "photo", still: true });
    check("the photo pulled", await look("photo-pulled", ...pull(60, 40)), { still: false });
    await job({ do: "again" }); await look("zoomed", ["key", "1"], ["wait", 1]); took("again after a look from close by", await job({ do: "again" })); check("again", await look("again3"), { state: "front", still: true }, true);
    took("word", await job({ do: "word", text: "Jo" })); check("a short one", await look("short"), { state: "behind", still: true });
  }),
]);
/** What the page needs for the recording, and the pretend computer besides. */
const shown = ["behind", "under", "pulled"], spare = ["front", "own"];
await release("-poster", TITLE, film, async () => {
  await Promise.all(files.filter(([n]) => [...shown, ...spare].includes(n)).map(([n, picture]) => pack(picture, `${shown.includes(n) ? out : tests}/poster-${n}.webp`)));
  const file = `${results}/poster.jpg`; await Bun.write(file, poster!); await Bun.$`sips -Z 1280 -s formatOptions 78 ${file} --out ${out}/poster.jpg`.quiet();
});
