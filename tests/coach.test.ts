import { expect, test } from "vitest";
import { dropper, FILMED, HAIR, likeness, onPhoto, placeAt, SAIL, sailColour, TOOL, UNDONE, type Place } from "../lessons/old-photo";
import { alike, difference, part, type Pixels } from "../src/live/compare";
import { coach, DONE, HIDDEN, reply, type Seen } from "../src/player/coach";
import { HOLD, RETURNING, Rewind } from "../src/player/rewind";
import { boxOpen, signsFrom, undoneSteps } from "../src/player/signs";
import { words } from "../src/wall/Sea";

const seen = (s: Partial<Seen> = {}): Seen => ({ colour: "pink", boxOpen: true, moved: false, dragged: false, clicked: false, undone: false, ...s });

test("the sail's colours, as measured on the real computer", () => {
  expect(sailColour([221, 169, 160])).toBe("pink");
  expect(sailColour([176, 134, 127])).toBe("pink"); // after an undo
  expect(sailColour([169, 203, 189])).toBe("green"); // the jacket
  for (const white of [[182, 181, 182], [177, 183, 182], [179, 181, 182], [186, 185, 179]]) expect(sailColour(white)).toBe("white"); // the sail, the sky, the hull, a shadow
  expect(sailColour([190, 182, 177])).toBe("other"); // the sea
  expect(sailColour([60, 60, 60])).toBeUndefined(); // the Levels box is in front of it
});
test("the teacher knows what was clicked", () => {
  for (const [place, spot] of Object.entries(FILMED)) if (place !== "jacket") expect(placeAt(onPhoto(spot)!)).toBe(place as Place);
  expect(onPhoto([740, 300])).toBeUndefined(); // beside the photo
  expect(onPhoto([1000, 300])).toBeUndefined(); // in the Levels box
  expect(placeAt(onPhoto([130, 250])!)).toBe("sail"); // the other boat's
});
test("the recording answers a click as GIMP would", () => {
  const clicked = { sail: [221, 165, 155], jacket: [152, 47, 54], sky: [229, 174, 167], hull: [236, 188, 179], sea: [153, 95, 95], boat: [142, 77, 74] } satisfies Record<keyof typeof FILMED, number[]>; // the dots under the six filmed clicks
  const became = { sail: "white", jacket: "green", sky: "white", hull: "white", sea: "other", boat: "white" } as const; // and what the real sail became
  for (const name of Object.keys(FILMED) as (keyof typeof FILMED)[]) { expect(dropper(clicked[name])).toBe(became[name]); expect(likeness(became[name], placeAt(onPhoto(FILMED[name])!))).toBe(name); }
  expect(likeness("white", "sea")).toBe("hull"); // white foam, not blue water
  expect(likeness("other", "hull")).toBe("sea"); // the side in the shade
});
test("the teacher never praises a click that changed nothing", () => {
  expect(coach("click", seen({ clicked: true, place: "sail" }))).toEqual({ step: "click", say: reply("pink") });
  expect(coach("click", seen({ colour: "white" }))).toBeUndefined();
  expect(coach("click", seen({ clicked: true, colour: undefined }))?.say).toContain("in front of the big sail");
});
test("after the good click the photo has a moment for itself, and only then the teacher goes on", () => {
  for (const phone of [false, true]) {
    expect(coach("click", seen({ clicked: true, colour: "white", place: "sail" }), phone)).toEqual({ step: "see", say: DONE });
    expect(coach("see", seen({ colour: "white" }), phone)).toBeUndefined();
  }
  expect(coach("see", seen({ colour: "white", rested: true }))).toMatchObject({ step: "drag", say: expect.stringContaining("Now drag the box") });
  expect(coach("see", seen({ colour: "white", rested: true }), true)).toMatchObject({ step: "ok", say: expect.stringContaining("Now tap OK") }); // a phone can't drag well
  expect(coach("see", seen({ colour: "white", dragged: true }))?.step).toBe("ok"); // whoever is faster than the teacher isn't held up
  expect(coach("see", seen({ colour: "white", boxOpen: false }))?.step).toBe("undo");
});
test("a wrong click gets the true reason, at any time before OK", () => {
  for (const step of ["click", "see", "drag", "ok"] as const) {
    expect(coach(step, seen({ clicked: true, colour: "green", place: "boat" }))).toEqual({ step: "click", say: reply("green", "boat") });
    expect(coach(step, seen({ clicked: true, colour: "other", place: "sea" }))?.say).toContain("blue");
  }
  expect(reply("white")).not.toContain("clue"); // a button did it, not a spot on the photo
});
test("a box dragged in front of the big sail has to go before anything else", () => {
  const seen = { boxOpen: true, clicked: false, dragged: false, moved: false, undone: false };
  for (const what of [{ dragged: true }, { clicked: true }]) expect(coach("click", { ...seen, ...what })).toEqual({ step: "click", say: "The box is in front of the big sail. Drag it away by its top bar." });
  expect(coach("click", { ...seen, dragged: true, moved: true, colour: "pink" })!.say).toContain("Now click the big sail");
});
test("moving the box: asked for, too early, or instead of the click", () => {
  expect(coach("drag", seen({ dragged: true, colour: "white" }))?.step).toBe("ok");
  expect(coach("click", seen({ dragged: true }))).toMatchObject({ step: "click", say: expect.stringContaining("Now click the big sail") });
  expect(coach("see", seen({ rested: true, moved: true, colour: "white" }))?.step).toBe("ok"); // not asked to do it twice
});
test("a box dragged so far that OK is gone comes back first", () => {
  for (const step of ["see", "drag", "ok"] as const) expect(coach(step, seen({ dragged: true, moved: true, hidden: true, colour: "white" }))).toEqual({ step: "drag", say: HIDDEN });
  expect(coach("see", seen({ rested: true, moved: true, hidden: true, colour: "white" }))).toEqual({ step: "drag", say: HIDDEN }); // it was moved before the click
  expect(coach("click", seen({ dragged: true, moved: true, hidden: true }))?.say).toContain("Now click the big sail"); // one thing at a time
  expect(coach("drag", seen({ dragged: true, moved: true, colour: "white" }))?.step).toBe("ok"); // it is back
  expect(coach("drag", seen({ moved: true, hidden: true, colour: "white" }))).toBeUndefined(); // said once
});
test("everyone's sea names nobody the first who isn't", () => {
  const dot = (x: number, y: number) => x + 1280 * (y + 720), totals = { pink: 0, white: 1, green: 0, other: 0 }, me = { x: 315, y: 123, colour: "white" as const };
  expect(words({ dots: [], totals: { ...totals, white: 0 } }, [])).toContain("Nobody"); expect(words({ dots: [], totals: { ...totals, white: 0 } }, [me])).toContain("You’re the first");
  expect(words({ dots: [dot(315, 123)], totals }, [me])).toContain("You’re the first");
  expect(words({ dots: [dot(40, 50)], totals }, [me])).toBe("One click so far. The big one is yours."); // the count is a few seconds behind
  expect(words({ dots: [dot(40, 50), dot(315, 123)], totals: { pink: 0, white: 1200, green: 3, other: 0 } }, [me, { ...me, x: 9 }])).toBe("1,203 clicks so far. 1,200 made the sea blue-grey, 3 made it green. The big ones are yours.");
});
test("closing the box: OK keeps the colours, Cancel loses them", () => {
  for (const step of ["click", "see", "drag", "ok"] as const) {
    expect(coach(step, seen({ boxOpen: false, colour: "white" }))?.step).toBe("undo");
    expect(coach(step, seen({ boxOpen: false }))?.step).toBe("lost");
    expect(coach(step, seen({ clicked: true, reset: true }))).toMatchObject({ step: "lost", say: expect.stringContaining("my settings") }); // "Reset": the box is open, but the next click would turn the photo black
  }
  expect(coach("undo", seen({ boxOpen: false, undone: true }))?.step).toBe("old");
  expect(coach("old", seen({ boxOpen: false, undone: true }))).toBeUndefined();
  expect(coach("old", seen({ boxOpen: false }))).toBeUndefined(); // still pink, so nothing to celebrate yet
  expect(coach("old", seen({ boxOpen: false, colour: "white" }))?.step).toBe("end");
  expect(coach("end", seen({ boxOpen: false, undone: true }))).toBeUndefined();
});

const plain = (value: number, width = 100, height = 100): Pixels => ({ data: new Uint8ClampedArray(width * height * 4).fill(value), width, height });
test("on a busy computer the photo loses its colours only after the teacher said that they are kept", () => {
  expect(coach("undo", seen({ boxOpen: false, cancelled: true }))?.step).toBe("lost");
  expect(coach("undo", seen({ boxOpen: false }))).toBeUndefined(); // pink, because the visitor holds the button
  expect(coach("old", seen({ boxOpen: false, cancelled: true }))).toBeUndefined();
});
test("screens are compared dot by dot, and a part can be left out or looked at alone", () => {
  const a = plain(0, 10, 10), b = plain(0, 10, 10);
  b.data[0] = 200;
  expect(difference(a, b)).toBe(0.01);
  expect(difference(a, b, { x: 0, y: 0, w: 1, h: 1 })).toBe(0);
  expect(difference(a, { ...b, width: 5 })).toBe(1);
  expect(part(b, { x: 0, y: 0, w: 2, h: 1 }).data).toHaveLength(8);
  const line = plain(0, 10, 10), lower = plain(0, 10, 10); line.data.fill(200, 4 * 40, 5 * 40); lower.data.fill(200, 5 * 40, 6 * 40);
  const box = { x: 2, y: 2, w: 6, h: 5 };
  expect(alike(lower, part(line, box), box)).toBe(true); // the same, one dot lower
  expect(alike(a, part(line, box), box)).toBe(false);
});

/** GIMP's history, seen through a line that answers after `lag` ms. The visitor's own steps come after the teacher's four.
 *  Like the real one it draws in pieces with a pause in between, which once fooled the button. `zoomed`: the visitor moved the photo, so nothing is familiar. `talk`: the voice is on, and needs so many ms for a sentence. */
function gimp(lag: number, { own = 0, zoomed = false, talk = 0 } = {}) {
  const W = 1280, H = 720, screen = (i: number) => plain(i * 42, W, H), history = Array.from({ length: 5 + own }, (_, i) => screen(Math.max(1, i))), top = history.length - 1;
  if (!zoomed) for (let y = HAIR.y + 10; y < HAIR.y + 20; y++) history[0].data.fill(200, (y * W + HAIR.x) * 4, (y * W + HAIR.x + HAIR.w) * 4);
  const known = [3, 2, 1].map(screen), signs = signsFrom(known[0], [...known, zoomed ? known[2] : history[0]]); // after one, two, three and four undos
  if (zoomed) signs.steps.forEach((s) => s.data.forEach((_, k) => { s.data[k] = k % 8 < 4 ? 0 : 255; })); // like nothing it will ever see
  const keys: string[] = [], said: string[] = [], shows = { width: W, height: H, data: history[top].data.slice() }, due: [at: number, step: number, from: number, to: number][] = [];
  let now = 0, step = top;
  const rewind = new Rewind((key) => {
    keys.push(key); const next = Math.max(0, Math.min(top, step + (key === "z" ? -1 : 1))); if (next === step) return;
    step = next; [0, 200, 600].forEach((ms, i) => due.push([now + lag + ms, next, i * 240, (i + 1) * 240]));
  }, signs, (moment) => now >= moment + 1500 + lag, () => now < until);
  let until = 0; const cut: string[] = []; // with the voice on: when the sentence is over, and which ones were cut short
  const at = () => history.findIndex((h) => !difference(h, shows, undefined, 0));
  const run = (ms: number, held: boolean) => {
    rewind.hold(held, now);
    for (const end = now + ms; now < end; now += 200) {
      for (due.sort((a, b) => a[0] - b[0]); due.length && due[0][0] <= now;) { const [, step, from, to] = due.shift()!; shows.data.set(history[step].data.subarray(from * W * 4, to * W * 4), from * W * 4); }
      rewind.look(shows, shows.data[(SAIL[1] * W + SAIL[0]) * 4] < 4 * 42, now);
      if (said.at(-1) !== rewind.say) { if (talk && rewind.say) { if (now < until) cut.push(said.at(-1)!); until = now + talk; } said.push(rewind.say); const n = UNDONE.indexOf(rewind.say); if (n >= 0 && !zoomed) expect(at()).toBe(3 - n); } // never ahead of the picture
    }
  };
  return { run, keys, said, cut, at, top, rewind };
}
test("whoever listens hears each step to its end, however late the picture comes", () => {
  for (const lag of [40, 800, 1200, 4000]) {
    const g = gimp(lag, { talk: 1900 }); g.run(600, false); g.run(16_000 + 5 * lag, true);
    expect(g.said).toEqual(["", ...UNDONE]); expect(g.cut, `${lag} ms late`).toEqual([]);
  }
}, 20_000);
test("holding the button undoes the teacher's four steps one by one, and letting go does them all again", () => {
  for (const lag of [40, 1200, 4000]) { // next door, a bad line, a terrible one
    const g = gimp(lag);
    g.run(600, false);
    g.run(8000 + 5 * lag, true);
    expect(g.keys.join("")).toBe("zzzz"); expect(g.at()).toBe(0); expect(g.said).toEqual(["", ...UNDONE]); expect(g.rewind.undone).toBe(true);
    g.run(4000 + lag, false);
    expect(g.keys.join("")).toBe("zzzzyyyy"); expect(g.at()).toBe(g.top); expect(g.rewind.undone).toBe(false);
    expect(g.said).toEqual(["", ...UNDONE, RETURNING, ""]); // on a slow line the photo is pink for seconds after the last key, and that must not look like a mistake
  }
}, 20_000);
test("letting go early, or pressing again on the way back, still ends where it began", () => {
  const g = gimp(300);
  g.run(400, false); g.run(1500, true); g.run(300, false); g.run(2500, true); g.run(5000, false);
  expect(g.at()).toBe(g.top); expect(g.said.at(-1)).toBe("");
});
test("the way back isn't taken for a box that was cancelled, however late the photo shows it", () => {
  for (const lag of [0, 200, 800]) {
    const { run, rewind, at, top } = gimp(lag); run(400, true); expect(rewind.idle).toBe(false);
    for (let ms = 0; ms < 6000 && !rewind.idle; ms += 200) run(200, false);
    expect(rewind.idle).toBe(true); expect(at()).toBe(top); // not a moment earlier: the photo is still pink then
  }
});
test("whoever only taps the button learns that it wants to be held", () => {
  const g = gimp(40);
  g.run(400, false); g.run(200, true); g.run(1000, false);
  expect(g.said.at(-1)).toBe(HOLD);
  g.run(4000, false); expect(g.said.at(-1)).toBe(""); expect(g.at()).toBe(g.top); // the one step it took back is there again
});
test("what the visitor did after OK is not called the teacher's work", () => {
  const g = gimp(300, { own: 2 });
  g.run(400, false); g.run(16_000, true);
  expect(g.said).toEqual(["", "That one was yours.", ...UNDONE]); expect(g.at()).toBe(0);
  g.run(6000, false); expect(g.at()).toBe(g.top);
});
test("it also finds the end of a photo that the visitor zoomed or moved", () => {
  const g = gimp(300, { zoomed: true });
  g.run(400, false); g.run(16_000, true);
  expect(g.said).toEqual(["", ...UNDONE]); expect(g.rewind.undone).toBe(true); // the last undo changed nothing in sight
  g.run(5000, false); expect(g.at()).toBe(g.top); expect(g.rewind.undone).toBe(false);
});
test("the page still knows the box and the steps when a light picture blurs them", () => {
  const W = 1280, H = 720, screen = (value: number, ink: number, slant: number) => { // letters of `ink` on GIMP's grey, and a photo of `value`
    const p = plain(value, W, H);
    for (let y = TOOL.y; y < TOOL.y + TOOL.h; y++) for (let x = TOOL.x; x < TOOL.x + TOOL.w; x++) p.data.fill((x + y * slant) % 4 < 2 ? ink : 60, (y * W + x) * 4, (y * W + x) * 4 + 4);
    return p;
  };
  const off = Array.from({ length: 71 }, (_, i) => ((i * 38) % 71) - 35), blurred = (p: Pixels) => { const data = p.data.slice(); for (let i = 0, k = 0; i < data.length; i++) { data[i] += off[k]; if (++k === 71) k = 0; } return { ...p, data }; }, closed = screen(100, 220, 1), undos = [100, 50, 150, 150].map((v) => screen(v, 220, 1));
  undos[3].data.fill(230, ((HAIR.y + 5) * W + HAIR.x) * 4, ((HAIR.y + 5) * W + HAIR.x + HAIR.w) * 4);
  const signs = signsFrom(closed, undos);
  expect(boxOpen(blurred(closed), signs)).toBe(false); expect(boxOpen(blurred(screen(100, 220, 3)), signs)).toBe(true); // other letters
  expect([0, 1, 2].map((i) => undoneSteps(blurred(undos[i]), signs))).toEqual([1, 2, 3]); expect(undoneSteps(blurred(screen(200, 220, 1)), signs)).toBe(0);
});
