// @vitest-environment node
// The lesson with the sail: what the page reads off pictures of the real program, and what the teacher makes of it.
import { readFile } from "node:fs/promises";
import { describe, expect, test } from "vitest";
import { DOWN, HOLD, LET_GO, NEAR, UP } from "../lessons/poster";
import { PosterComputer, start } from "../dev/pretend-poster";
import { unpack } from "../dev/webp";
import type { Pixels } from "../src/live/compare";
import { AGAIN, BEHIND, clean, coach, DARE, FRONT, FURTHER, PULL, type Seen, STACKED, type Step, THERE, TOO_FAR, TOO_HIGH, UNDER } from "../src/poster/coach";
import { learn, read, READABLE } from "../src/poster/read";

const see = (data: Uint8Array): Pixels => ({ data: new Uint8ClampedArray(data), width: 1280, height: 720 }), film = see(start), known = learn(film);
const real = async (name: string, folder = "public/film") => read(see(await unpack(await readFile(`${import.meta.dirname}/../${folder}/poster-${name}.webp`))), known);

test("reads the pile off the real screen", async () => {
  expect(read(film, known)).toMatchObject({ state: "front", held: "word", share: 1, still: true });
  const [behind, pulled, under, front, own] = await Promise.all([real("behind"), real("pulled"), real("under"), real("front", "dev/pictures"), real("own", "dev/pictures")]);
  expect(behind).toMatchObject({ state: "behind", held: "word", still: true, edge: false }); expect(behind.share).toBeLessThan(0.7);
  expect(pulled).toMatchObject({ state: "behind", still: true }); expect(pulled.share).toBeGreaterThan(READABLE); expect(under).toMatchObject({ state: "under", share: 0, still: true });
  expect(front).toMatchObject({ state: "front", still: true }); expect(own).toMatchObject({ state: "behind", held: "word", still: true });
});

test("the pretend computer does what the real one did", () => {
  const press = (c: PosterComputer, x: number, y: number, to = [x, y]) => { c.mouse(x, y, true); c.mouse(to[0], to[1], false); }, is = (c: PosterComputer) => read(see(c.picture), known);
  const c = new PosterComputer(); expect(is(c)).toMatchObject({ state: "front", still: true }); press(c, ...UP); expect(is(c).state).toBe("front");
  press(c, ...DOWN); expect(is(c)).toMatchObject({ state: "behind", held: "word", still: true }); expect(is(c).share).toBeLessThan(READABLE);
  press(c, ...HOLD, [...LET_GO]); expect(is(c)).toMatchObject({ state: "behind", still: true, edge: false }); expect(is(c).share).toBeGreaterThan(READABLE);
  press(c, ...HOLD, [HOLD[0] + 100, HOLD[1]]); expect(is(c)).toMatchObject({ edge: true }); expect(is(c).share).toBeLessThan(READABLE);
  press(c, ...DOWN); press(c, ...DOWN); expect(is(c)).toMatchObject({ state: "under", share: 0 }); press(c, ...UP); press(c, ...UP); press(c, ...UP); expect(is(c).state).toBe("front");
  press(c, ...DOWN); press(c, 1000, 389); expect(is(c)).toMatchObject({ state: "behind", held: "sail", still: true }); press(c, ...HOLD, [HOLD[0] - 90, HOLD[1]]); expect(is(c).still).toBe(false);
  press(c, ...DOWN); expect(is(c)).toMatchObject({ state: "front", still: false }); press(c, ...DOWN); expect(is(c).state).toBe("unclear"); c.again(); expect(is(c)).toMatchObject({ state: "front", held: "word", share: 1, still: true }); c.word("LAGOS"); expect(is(c)).toMatchObject({ state: "behind", held: "word", still: true });
});
test("a thumb between the arrows means the nearer one", () => { for (const [x, y] of [UP, DOWN]) expect(x > NEAR.x && x < NEAR.x + NEAR.w && y > NEAR.y && y < NEAR.y + NEAR.h).toBe(true); expect(UP[0]).toBeLessThan(NEAR.between); expect(DOWN[0]).toBeGreaterThan(NEAR.between); });

describe("the teacher's next words", () => {
  const says = (step: Step, s: Partial<Seen>, phone = false) => { const a = coach(step, { state: "behind", share: 0.5, edge: false, still: true, dragged: false, own: false, rested: false, ...s }, phone); return a && [a.step, a.say]; };
  test("the way through", () => {
    expect(says("lower", { state: "front", share: 1 })).toBeUndefined(); expect(says("lower", { state: "front", share: 1, dragged: true })).toEqual(["lower", FRONT]); expect(says("lower", {})).toEqual(["behind", BEHIND]);
    expect(says("behind", {})).toBeUndefined(); expect(says("behind", { rested: true })).toEqual(["pull", PULL]); expect(says("behind", { rested: true, share: 0.9 })).toEqual(["there", THERE]);
    expect(says("pull", {})).toBeUndefined(); expect(says("pull", { dragged: true })).toEqual(["pull", FURTHER]); expect(says("pull", { dragged: true, edge: true })).toEqual(["pull", TOO_FAR]); expect(says("pull", { share: 0.9 })).toEqual(["there", THERE]);
    expect(says("there", { share: 1 })).toBeUndefined(); expect(says("there", { share: 1, rested: true })).toEqual(["dare", DARE(false)]); expect(says("dare", { share: 1, rested: true })).toBeUndefined();
    expect(says("dare", { state: "under", share: 0 })).toEqual(["raise", UNDER(false)]); expect(says("raise", { state: "under", share: 0 })).toBeUndefined(); expect(says("raise", { share: 1 })).toEqual(["stacked", STACKED]); expect(says("raise", {})).toEqual(["pull", AGAIN]);
    expect(says("stacked", { share: 0.2, dragged: true, rested: true })).toBeUndefined();
  });
  test("too high, wherever they are, and never a word about a pile that it can't read", () => {
    for (const step of ["behind", "pull", "there", "dare", "raise", "stacked", "yours"] as const) { expect(says(step, { state: "front" })).toEqual(["lower", TOO_HIGH(false)]); expect(says(step, { state: "unclear" })).toBeUndefined(); expect(says(step, { still: false })).toBeUndefined(); }
    expect(says("gone", { state: "front" })).toBeUndefined();
  });
  test("with a word of their own, where it stands is up to them", () => { const own = true; expect(says("yours", { own, dragged: true })).toBeUndefined(); expect(says("yours", { own, state: "under" })).toEqual(["raise", UNDER(false)]); expect(says("raise", { own })).toEqual(["yours", STACKED]); expect(says("lower", { own })).toEqual(["yours", STACKED]); });
  test("a finger taps, and never clicks", () => { for (const [step, s] of [["there", { share: 1, rested: true }], ["dare", { state: "under" }], ["dare", { state: "front" }]] as const) expect(says(step, s, true)![1]).not.toMatch(/click/i); });
});

test("one short line of letters reaches the program", () => { expect(clean("<b>abcdefghijklmnop")).toBe("babcdefghijk"); expect(clean("  Mum & Dad")).toBe("Mum & Dad"); expect(clean("Ọlámidé")).toBe("Ọlámidé"); expect(clean("東京\n1973")).toBe("東京1973"); expect(clean("\"')(")).toBe("'"); });
