// @vitest-environment node
// The lessons that are lists of screens: each list must hold together, and the page must know every filmed screen again.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { describe, expect, test } from "vitest";
import { inside, middle, onward, stepOf, words } from "../lessons/kit";
import { after, COUNTED, KITS, kitOf, MANUALS, SHELF, STEPS } from "../lessons/shelf";
import { KitComputer, startOf } from "../dev/pretend-kit";
import { unpack } from "../dev/webp";
import type { Pixels } from "../src/live/compare";
import { task } from "../src/friend/words";
import { ARTS } from "../src/kit/art";
import { nearest, type Pictures } from "../src/kit/read";
import { clean } from "../src/kit/words";

const see = (data: Uint8Array): Pixels => ({ data: new Uint8ClampedArray(data), width: 1280, height: 720 });

test("every lesson has a page of its own, and the last one leads back to the first", () => {
  for (const what of ["id", "page", "film", "kind", "title", "short"] as const) expect(new Set(SHELF.map((l) => l[what])).size).toBe(SHELF.length);
  const been: string[] = []; for (let id = SHELF[0].id; !been.includes(id); id = SHELF.find((l) => `/${l.page}` === after(id).href)!.id) been.push(id); expect(been).toEqual(SHELF.map((l) => l.id));
});
test("what the page counts is known to Convex, and nothing else is", () => {
  for (const k of KITS) { expect(COUNTED.has(k.id)).toBe(true); expect(kitOf(k.id)).toBe(k); for (const s of Object.keys(k.scenes)) { expect(STEPS.has(stepOf(k.id, s))).toBe(true); expect(kitOf(stepOf(k.id, s))).toBe(k); } }
  expect(COUNTED.has("picture:nowhere")).toBe(false); expect(kitOf("click")).toBeUndefined();
});
test("only letters, numbers and simple signs get into a document", () => { expect(clean("  <b>Ọlá’s</b> dog\n🐶!", 40)).toBe("bỌlá’s/b dog!"); expect(clean("ééééé", 3)).toBe("ééé"); });

describe.each(KITS)("$id", (k) => {
  const { scenes } = k, all = Object.entries(scenes);
  test("its list holds together", () => {
    for (const [name, s] of all) {
      expect(stepOf(k.id, name).length).toBeLessThanOrEqual(20); // Convex keeps 20 letters of a step
      for (const way of s.ways ?? []) { expect(scenes[way.to], `${name} → ${way.to}`).toBeDefined(); const [what, x, y] = way.do[0]; if (["click", "drag", "double"].includes(what)) expect(inside([x as number, y as number], way.on), `${name} → ${way.to}`).toBe(true); }
      if (s.done || s.back || s.then) { expect(s.tip).toBeUndefined(); if (!s.done) expect(s.ways).toBeUndefined(); if (s.then) expect(scenes[s.then.to]).toBeDefined(); } else { expect(s.ways?.[0].help, name).toBeTruthy(); expect(s.tip, name).toBeTruthy(); }
      if (s.ways) expect(s.ways.slice(1).every((w) => !w.help)).toBe(true);
      expect(task(stepOf(k.id, name), false), name).toBeTruthy();
      for (const say of [...s.say, s.again, s.tip]) if (say) { expect(words(say, true)).not.toMatch(/[{}]|\bclick/i); expect(words(say, false)).not.toMatch(/[{}]|\btap\b/i); expect(say.length, say).toBeLessThan(125); }
    }
    let at = "start"; for (let n = 0; !scenes[at].done; n++) { expect(n).toBeLessThan(12); at = onward(scenes[at])[0].to; } // the good way ends somewhere
    for (const [at, line] of Object.entries(k.line)) { expect(MANUALS[stepOf(k.id, line)]).toBeDefined(); expect(at in scenes || at in k.stages, at).toBe(true); }
    for (const s of k.home.steps) if (typeof s !== "string") expect(k.manual[s[1]]).toBeDefined();
    for (const stage of Object.keys(k.stages)) expect(k.say[stage], stage).toBeTruthy();
  });
  test.runIf(!!startOf(k.id))("the page knows every filmed screen, and the pretend computer goes every way of the list", async () => {
    const known: Pictures = { start: see(startOf(k.id)!) }, free = new Set(all.filter(([, s]) => s.free).map(([n]) => n)), shown = new Set(["start"]);
    for (const [name] of all) { const file = `${import.meta.dirname}/../public/film/${k.id}-${name}.webp`; if (!existsSync(file)) continue; const is = see(await unpack(await readFile(file))); shown.add(name); if (!free.has(name)) known[name] = is; }
    const read = ARTS[k.id].read ?? nearest(k.watch); expect(read(known.start, known, "start")).toBe("start");
    const c = new KitComputer(k.id), is = (from: string) => read(see(c.picture), known, from); c.key(1, true); expect(is("start")).toBeUndefined(); c.again();
    for (const [from, s] of all) for (const way of onward(s)) {
      if (!shown.has(from) || !shown.has(way.to)) continue;
      const path = route(scenes, from); if (!path) continue; c.again(); for (const w of path) go(c, w); go(c, way); expect(is(from), `${from} → ${way.to}`).toBe(way.to);
    }
  });
});
type Scenes = (typeof KITS)[number]["scenes"]; type W = NonNullable<Scenes[string]["ways"]>[number];
function go(c: KitComputer, w: W) { const pull = w.do.find(([what]) => what === "drag") as number[] | undefined, [x, y] = pull ? [pull[1], pull[2]] : w.only ? (w.do.find(([what]) => what === "click") as number[]).slice(1) : middle(w.on), to = pull ? [pull.at(-2)!, pull.at(-1)!] : [x, y]; c.mouse(x, y, true); c.mouse(to[0], to[1], false); }
/** The shortest way to a screen. */
function route(scenes: Scenes, to: string) { let paths: { at: string; ways: W[] }[] = [{ at: "start", ways: [] }]; const seen = new Set(["start"]); while (paths.length) { const hit = paths.find((p) => p.at === to); if (hit) return hit.ways; paths = paths.flatMap((p) => onward(scenes[p.at]).filter((w) => !seen.has(w.to)).map((w) => { seen.add(w.to); return { at: w.to, ways: [...p.ways, w] }; })); } }
