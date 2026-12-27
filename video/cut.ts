// Writes the demo video's project (video/cut) from one list of shots: which stretch of which take, where the camera looks, and what is said when.
// Usage: bun video/cut.ts          then, in video/cut: npx hyperframes check, npx hyperframes render
//        SKIP=1 bun video/cut.ts   without cutting the footage again
import { copyFile, mkdir, rm } from "node:fs/promises";
import { homedir } from "node:os";

const HERE = import.meta.dir, OUT = `${HERE}/cut`, TAKES = `${HERE}/takes`, SFX = process.env.SFX ?? `${homedir()}/.claude/skills/media-use/audio/assets/sfx`;
const HIGH = 865, BASE: Cam = [640, 336, 1.5]; // the picture's height above the band with the words, and the camera that shows the page's whole frame
const CREAM = "#f3e8c9", INK = "#2e1a10", ORANGE = "#d4501a", AMBER = "#e79a2d", RUST = "#8e2f14"; // the page's colours, the cream as the footage has it

type Cam = [x: number, y: number, scale: number]; // the page's own pixels, and how many of the film's each of them gets
type Move = { at: number; to: Cam; takes?: number };
type Shot = { id: string; take: string; from: number; to: number; rate?: number; cam?: Cam; moves?: Move[]; box?: "laptop" | "phone"; beside?: boolean; bleed?: boolean };
type Voice = { at: number; id: string; words?: number; shown?: boolean; small?: string; until?: number }; // `at` in seconds of the scene; `words` ends it early
type Sound = { at: number; file: keyof typeof LOUD };
type Scene = { id: string; shots: Shot[]; voice?: Voice[]; sounds?: Sound[]; extra?: (at: (shot: string, media: number) => number) => { voice?: Voice[]; sounds?: Sound[] } };

const LOUD = { click: 0.55, "key-press": 0.9, "whoosh-short": 0.22, pop: 0.3 } as const, LONG = { click: 0.36, "key-press": 0.13, "whoosh-short": 0.57, pop: 0.7 }, PEAK = { click: 0.055, "key-press": 0.075, "whoosh-short": 0.14, pop: 0.117 };
const teacher = (await Bun.file(`${HERE}/../src/voice/teacher.json`).json()).lines as Record<string, { id: string; ms: number; words: number[] }>;
const extra = (await Bun.file(`${OUT}/assets/voice/extra.json`).json()) as Record<string, { text: string; ms: number; words: number[] }>;
const SAID = {
  sails: "This photo is from 1973. These sails were white.", turn: "Your turn. Click the big sail. Yes, in the video.", gone: "You did that. Fifty years of pink, gone.",
  real: "It’s a real window on a real computer. Press OK in it to keep your colours.", red: "You picked something red, so the photo went green. Try the big sail.",
  nuts: "Only the names moved. Now Hana has the nut allergy, and Zoe gets the walnut cake.", behind: "There it is, half behind the sail. Pull it wherever you like.", poster: "That’s your poster, just as GIMP made it. Keep it.", bringing: "Bringing it all back…",
};

const SCENES: Scene[] = [
  { id: "open", shots: [
    { id: "faded", take: "film", from: 3.97, to: 8.5, cam: [640, 335, 1.97], moves: [{ at: 7.55, to: BASE, takes: 0.8 }] },
    { id: "click", take: "photo", from: 11.95, to: 22.3, moves: [{ at: 15.2, to: [447, 332, 2.05], takes: 0.9 }] },
  ], extra: (at) => ({ voice: [{ id: "sails", at: 0.12 }, { id: "turn", at: at("click", 12.05) }, { id: "gone", at: at("click", 18.86) }] }) },
  { id: "took", shots: [
    { id: "after", take: "photo", from: 22.3, to: 25.6, cam: [447, 332, 2.05], moves: [{ at: 22.35, to: BASE, takes: 0.8 }] },
    { id: "before", take: "photo", from: 10.45, to: 15.95, cam: [640, 293, 1.5], moves: [{ at: 12.15, to: [880, 158, 2.7], takes: 0.7 }, { at: 13.9, to: [880, 500, 2.7], takes: 0.6 }] },
    { id: "drag", take: "photo", from: 37.6, to: 43.2 },
  ], extra: (at) => ({ voice: [{ id: "wasnt", at: 0.2 }, { id: "tookOver", at: at("before", 10.55) }, { id: "real", at: at("drag", 40.15), words: 8 }] }) },
  { id: "wrong", shots: [
    { id: "jacket", take: "photo", from: 26.45, to: 33.0, moves: [{ at: 27.2, to: [447, 340, 2.05], takes: 0.8 }] },
    { id: "hold", take: "photo", from: 59.5, to: 77.5, rate: 3, cam: [640, 511.7, 1.5], moves: [{ at: 60.95, to: BASE, takes: 0.7 }] },
  ], extra: (at) => ({ voice: [{ id: "wrong", at: 0.4 }, { id: "red", at: at("jacket", 29.72), words: 9 }, { id: "back", at: at("hold", 59.75) }, { id: "bringing", at: at("hold", 73.6) }] }) },
  { id: "list", shots: [
    { id: "which", take: "list", from: 11.85, to: 16.8, moves: [{ at: 13.9, to: [510, 338, 2.45], takes: 0.8 }] },
    { id: "nuts", take: "list", from: 17.55, to: 24.6, cam: [330, 344, 2.4] },
  ], extra: (at) => ({ voice: [{ id: "list", at: 0.15 }, { id: "nuts", at: at("nuts", 18.0) }] }) },
  { id: "sail", shots: [
    { id: "down", take: "poster", from: 18.7, to: 22.55, moves: [{ at: 20.7, to: [447, 330, 2], takes: 0.8 }] },
    { id: "word", take: "poster", from: 45.3, to: 46.95, cam: [640, 335, 2.7] },
    { id: "there", take: "poster", from: 49.45, to: 52.6, cam: [447, 325, 2] },
    { id: "kept", take: "poster", from: 62.65, to: 66.2 },
  ], extra: (at) => ({ voice: [{ id: "sail", at: 0.15 }, { id: "behind", at: at("there", 50.2), words: 7 }, { id: "poster", at: at("kept", 62.8) }], sounds: [45.5, 45.63, 45.8, 46, 46.15, 46.3, 46.45, 46.6].map((m) => ({ at: at("word", m), file: "key-press" as const })) }) },
  { id: "friend", shots: [
    { id: "ask", take: "friend", from: 18.2, to: 18.95, cam: [702, 700, 2.4] }, { id: "code", take: "friend", from: 19.5, to: 20.36, cam: [245, 336, 2.65], bleed: true },
    { id: "laptop", take: "friend", from: 27.4, to: 32.8, box: "laptop" }, { id: "phone", take: "phone", from: 27.4 - 19.039, to: 32.8 - 19.039, box: "phone", beside: true },
    { id: "laptop2", take: "friend", from: 38.5, to: 40.3, box: "laptop" }, { id: "phone2", take: "phone", from: 38.5 - 19.039, to: 40.3 - 19.039, box: "phone", beside: true },
  ], extra: (at) => ({ voice: [{ id: "friend", at: 0.1 }], sounds: [{ at: at("laptop", 27.98), file: "pop" }] }) },
  { id: "under", shots: [
    { id: "daytona", take: "list", from: 12.2, to: 15.95, cam: [860, 466, 2.9] },
    { id: "convex", take: "poster", from: 25.8, to: 31.1, cam: [900, 120, 3.4] },
    { id: "assembly", take: "film", from: 4.3, to: 7.2, cam: [980, 135, 3.2] },
    { id: "firecrawl", take: "stuck", from: 20.2, to: 23.7, cam: [840, 470, 2.6] },
    { id: "sentry", take: "stuck", from: 17.6, to: 19.85, rate: 0.75, cam: [560, 620, 2.2], moves: [{ at: 18.8, to: [420, 285, 2.2], takes: 0.6 }] },
  ], extra: (at) => ({ voice: [
    { id: "daytona", at: 0.2, small: "Tested with 19 at once. The slowest waited 2.9 seconds.", until: at("daytona", 15.85) }, { id: "convex", at: at("convex", 26), small: "One turn costs about 1 cent.", until: at("convex", 31) },
    { id: "assembly", at: at("assembly", 4.4), small: "247 sentences, each recorded once." }, { id: "firecrawl", at: at("firecrawl", 20.35), small: "Checked again every week." }, { id: "sentry", at: at("sentry", 17.7), small: "Never who, only where." },
  ] }) },
];
/** Where a sentence that needs two lines breaks (/), and where the next card begins (|). */
const BREAKS: Record<string, string> = {
  red: "You picked something red, / so the photo went green.", back: "Hold one button, and everything runs backwards. / My work too.", list: "Another lesson sorts a guest list. / One of these two buttons ruins the party.",
  nuts: "Only the names moved. | Now Hana has the nut allergy, / and Zoe gets the walnut cake.", sail: "The third one puts a word behind a sail. / Any word you like.", friend: "Stuck? Send a friend the link. | They point at your screen from their phone, / with a hand of their own.",
};
const TITLE = 4.75, LAP = 0.4, END = 8.4; // the title card's length, how long its stripes take to close and open, and the last card's

// ---- When everything happens
const length = (s: Shot) => (s.to - s.from) / (s.rate ?? 1), r = (n: number) => Math.round(n * 1000) / 1000, frame = (n: number) => Math.round(n * 30) / 30;
type Placed = Shot & { start: number; lasts: number };
const placed = new Map<string, { start: number; lasts: number; shots: Placed[] }>(); let clock = 0;
const voices: (Voice & { scene: string })[] = [], sounds: Sound[] = [];
for (const scene of SCENES) {
  if (scene.id === "wrong") clock = frame(clock + TITLE);
  let t = 0, last = 0; const shots: Placed[] = [];
  for (const s of scene.shots) { const lasts = frame(length(s)), start = s.beside ? last : t; shots.push({ ...s, start, lasts }); if (!s.beside) { last = t; t = frame(t + lasts); } }
  placed.set(scene.id, { start: clock, lasts: t, shots });
  const at = (id: string, media: number) => { const s = shots.find((x) => x.id === id)!; return s.start + (media - s.from) / (s.rate ?? 1); }, more = scene.extra?.(at);
  for (const v of [...(scene.voice ?? []), ...(more?.voice ?? [])]) voices.push({ ...v, at: v.at + clock, until: v.until === undefined ? undefined : v.until + clock, scene: scene.id });
  for (const s of [...(scene.sounds ?? []), ...(more?.sounds ?? [])]) sounds.push({ ...s, at: s.at + clock });
  for (const s of shots) if (!s.beside) for (const l of (await Bun.file(`${TAKES}/${s.take}.json`).json()).log as { at: number; down?: number[] }[]) // every click in the footage is heard, a pull only as it begins
    if (l.down && l.at >= s.from && l.at < s.to) sounds.push({ at: clock + at(s.id, l.at), file: "click" });
  clock = frame(clock + t);
}
const titleAt = placed.get("wrong")!.start - TITLE, endAt = clock, TOTAL = frame(clock + END);
voices.push({ id: "title", at: titleAt + 0.3, shown: false, scene: "title" }, { id: "click", at: endAt + 0.75, until: endAt + 4.35, scene: "end" }, { id: "free", at: endAt + 4.55, shown: false, scene: "end" });
const wipes = [placed.get("list")!.start, placed.get("sail")!.start];
sounds.push({ at: titleAt - 0.1, file: "whoosh-short" }, ...wipes.map((at) => ({ at: at - 0.05, file: "whoosh-short" as const })));

// ---- The footage, the voice and the sounds, each cut to what is used
await mkdir(`${OUT}/compositions`, { recursive: true }); for (const d of ["shots", "voice", "sfx", "fonts", "said"]) await mkdir(`${OUT}/assets/${d}`, { recursive: true });
const ffmpeg = async (...args: string[]) => { const p = Bun.spawn(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", ...args], { stderr: "inherit" }); if (await p.exited) throw new Error(`ffmpeg ${args.join(" ")}`); };
if (process.env.SKIP !== "1") {
  await rm(`${OUT}/assets/shots`, { recursive: true, force: true }); await mkdir(`${OUT}/assets/shots`);
  const todo = [...placed.values()].flatMap((p) => p.shots), work = async () => { for (let s = todo.pop(); s; s = todo.pop())
    await ffmpeg("-ss", `${s.from}`, "-i", `${TAKES}/${s.take}.mp4`, "-an", "-vf", `setpts=(PTS-STARTPTS)/${s.rate ?? 1},fps=30`, "-t", `${s.lasts + 0.1}`, "-c:v", "libx264", "-preset", "fast", "-crf", "12", "-g", "15", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart", `${OUT}/assets/shots/${s.id}.mp4`); };
  await Promise.all([work(), work(), work()]);
}
const said = await Promise.all(voices.map(async (v) => {
  const mine = extra[v.id], text = mine?.text ?? SAID[v.id as keyof typeof SAID], got = mine ?? teacher[text], words = text.split(" ").slice(0, v.words), lasts = r(v.words ? got.words[v.words] / 1000 - 0.05 : got.ms / 1000);
  await ffmpeg("-i", mine ? `${OUT}/assets/voice/${v.id}.mp3` : `${HERE}/../public/voice/${teacher[text].id}.mp3`, "-t", `${lasts}`, "-af", `acompressor=threshold=0.09:ratio=3:attack=4:release=90:makeup=2.6,alimiter=limit=0.8:level=disabled,afade=t=out:st=${Math.max(0, lasts - 0.06)}:d=0.06`, "-ar", "48000", `${OUT}/assets/said/${v.id}.wav`);
  return { ...v, at: r(v.at), words, times: got.words, lasts };
}));
said.sort((a, b) => a.at - b.at);
for (const f of Object.keys(LOUD)) await copyFile(`${SFX}/${f}.mp3`, `${OUT}/assets/sfx/${f}.mp3`);
await copyFile(`${HERE}/../node_modules/@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2`, `${OUT}/assets/fonts/caprasimo.woff2`);
await copyFile(`${HERE}/../node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2`, `${OUT}/assets/fonts/jost.woff2`);
await copyFile(`${TAKES}/my-poster.jpg`, `${OUT}/assets/poster.jpg`);

// ---- The pages
const FONTS = `@font-face { font-family: "Caprasimo"; src: url("assets/fonts/caprasimo.woff2") format("woff2"); } @font-face { font-family: "Jost"; font-weight: 100 900; src: url("assets/fonts/jost.woff2") format("woff2"); }`;
const file = (id: string, css: string, body: string, js: string) => Bun.write(`${OUT}/compositions/${id}.html`, `<template>
  <style>
    ${FONTS}
    #root { position: absolute; inset: 0; overflow: hidden; }
    ${css}
  </style>
  <div id="root" data-composition-id="${id}" data-width="1920" data-height="1080">
${body}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
${js}
    window.__timelines["${id}"] = tl;
  </script>
</template>
`);
/** Where the page has to lie for the camera to look there. It never looks past the page's edge, unless the shot bleeds. */
const lie = ([x, y, s]: Cam, bleed?: boolean) => { const free = (v: number, low: number) => (bleed ? v : Math.min(0, Math.max(low, v))); return { x: r(free(960 - x * s, 1920 - 1280 * s)), y: r(Math.min(0, Math.max(HIGH - 800 * s, HIGH / 2 - y * s))), scale: r(s / 1.5) }; };
const STRIPES = (y: number, h: number) => `linear-gradient(${AMBER} 0 33.33%, ${ORANGE} 0 66.66%, ${RUST} 0) 0 ${y}px / 100% ${h}px no-repeat`;
for (const scene of SCENES) {
  const p = placed.get(scene.id)!, boxes = p.shots.some((s) => s.box), devices = { laptop: [] as string[], phone: [] as string[] };
  const body = p.shots.map((s, i) => {
    const video = `<video id="${scene.id}-${s.id}" class="clip" src="assets/shots/${s.id}.mp4" data-start="${r(s.start)}" data-duration="${r(s.lasts)}" data-track-index="${s.beside ? 2 : 1}" muted playsinline></video>`;
    if (s.box) { devices[s.box].push(video); return ""; }
    return `    <div class="cam" id="${scene.id}-${s.id}-cam" style="z-index: ${i + 2}">${s.bleed ? `<i class="clip left" id="${scene.id}-${s.id}-left" data-start="${r(s.start)}" data-duration="${r(s.lasts)}" data-track-index="3"></i>` : ""}${video}</div>`;
  }).filter(Boolean).join("\n");
  const js = p.shots.filter((s) => !s.box).flatMap((s) => {
    const cam = `"#${scene.id}-${s.id}-cam"`; let was = lie(s.cam ?? BASE, s.bleed);
    return [`    gsap.set(${cam}, ${JSON.stringify(was)});`, ...(s.moves ?? []).map((m, n) => { const to = lie(m.to, s.bleed), line = `    tl.fromTo(${cam}, ${JSON.stringify(was)}, ${JSON.stringify({ ...to, duration: m.takes ?? 0.7, ease: "power3.inOut", immediateRender: false })}, ${r(s.start + (m.at - s.from) / (s.rate ?? 1))});`; was = to; return line; })];
  });
  const frames = p.shots.filter((s) => s.box && !s.beside); // laptop and phone stand on the page's own ground
  if (boxes) js.push(`    tl.fromTo("#stage", { opacity: 0 }, { opacity: 1, duration: 0.01 }, ${r(frames[0].start)});`, `    tl.fromTo(".phone", { y: 900 }, { y: 0, duration: 0.6, ease: "expo.out" }, ${r(frames[0].start)});`);
  await file(scene.id, `.cam { position: absolute; left: 0; top: 0; width: 1920px; height: 1200px; transform-origin: 0 0; } .cam video { position: absolute; left: 0; top: 0; width: 1920px; height: 1200px; }
    .left { position: absolute; right: 100%; top: 0; width: 300px; height: 1200px; background: ${STRIPES(431, 144)}, ${CREAM}; }${boxes ? `
    #stage { position: absolute; inset: 0; z-index: 20; background: ${STRIPES(360, 144)}, ${CREAM}; }
    .laptop { position: absolute; left: 88px; top: 40px; width: 1256px; height: 785px; overflow: hidden; border-radius: 26px; box-shadow: 0 0 0 10px ${INK}; } .laptop video { position: absolute; left: -169px; top: -7px; width: 1595px; height: 997px; }
    .phone { position: absolute; left: 1440px; top: 32px; width: 392px; height: 800px; overflow: hidden; border-radius: 46px; box-shadow: 0 0 0 12px ${INK}; background: ${CREAM}; } .phone video { position: absolute; left: 0; top: 18px; width: 392px; height: 764px; }` : ""}`,
    `${body}${boxes ? `\n    <div id="stage">\n      <div class="laptop">${devices.laptop.join("")}</div>\n      <div class="phone">${devices.phone.join("")}</div>\n    </div>` : ""}`, js.join("\n"));
}
// The words, in the page's own band and in its own way: each one lights up as it is spoken.
const spoken = said.filter((v) => v.shown !== false).flatMap((v) => {
  const parts: { words: string[]; from: number }[] = [{ words: [], from: 0 }]; let n = 0;
  for (const w of (BREAKS[v.id] ?? v.words.join(" ")).split(" ")) if (w === "|") parts.push({ words: [], from: n }); else { parts.at(-1)!.words.push(w); if (w !== "/") { if (w !== v.words[n]) throw new Error(`${v.id}: “${w}” isn't “${v.words[n]}”`); n++; } }
  return parts.map((p, i) => ({ id: i ? `${v.id}-${i + 1}` : v.id, words: p.words, small: v.small, at: r(v.at + (p.from ? v.times[p.from] / 1000 : 0)), times: v.times.slice(p.from).map((t) => r(v.at + t / 1000)), end: i < parts.length - 1 ? 1e9 : (v.until ?? v.at + v.lasts + 0.35) }));
});
const shown = spoken.map((v, i, all) => ({ ...v, off: r(Math.min(v.end, (all[i + 1]?.at ?? 1e9) - 0.06)) }));
await file("words", `#band { position: absolute; left: 0; right: 0; top: ${HIGH}px; bottom: 0; background: ${CREAM}; }
    .line { position: absolute; left: 160px; right: 160px; top: ${HIGH}px; bottom: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding-bottom: 14px; }
    .line p { max-width: 1500px; color: ${RUST}; font: 400 56px/1.14 "Caprasimo", serif; text-wrap: balance; } .line small { margin-top: 10px; color: ${INK}; font: 500 36px/1.2 "Jost", sans-serif; }`,
  `    <div id="band"></div>\n${shown.map((v) => `    <div class="clip line" id="line-${v.id}" data-start="${r(v.at - 0.05)}" data-duration="${r(v.off - v.at + 0.05)}" data-track-index="1"><p>${v.words.map((w) => (w === "/" ? "<br />" : `<span>${w}</span>`)).join(" ")}</p>${v.small ? `<small>${v.small}</small>` : ""}</div>`).join("\n")}`,
  shown.map((v) => `    ${JSON.stringify(v.words.filter((w) => w !== "/").map((_, i) => v.times[i]))}.forEach((at, i) => tl.fromTo(document.querySelectorAll("#line-${v.id} span")[i], { opacity: 0.5 }, { opacity: 1, duration: 0.1, ease: "none" }, at));`).join("\n"));
// The same words as a file that YouTube takes.
{ const stamp = (t: number) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace(".", ","), unseen = said.filter((v) => v.shown === false);
  const all = [...shown.map((v) => ({ at: v.at, off: v.off, text: v.words.filter((w) => w !== "/").join(" ") })), ...unseen.map((v) => ({ at: v.at, off: v.at + v.lasts, text: v.words.join(" ") }))].sort((a, b) => a.at - b.at);
  await Bun.write(`${HERE}/your-turn.srt`, all.map((v, i) => `${i + 1}\n${stamp(v.at)} --> ${stamp(v.off)}\n${v.text}\n`).join("\n")); }
// The title: the page's stripes close over the picture, grow until they are the ground, and give way again.
{ const t = said.find((v) => v.id === "title")!, when = (i: number) => r(LAP + t.at - titleAt + t.times[i] / 1000), long = r(TITLE + LAP * 2), out = r(TITLE + LAP - 0.05);
  const bars = [[0, 270, 360], [270, 500, 408], [770, 310, 456]] as const;
  await file("title", `.half { position: absolute; top: 0; width: 960px; height: 1080px; overflow: hidden; } #title-l { left: 0; } #title-r { left: 960px; } .half i { position: absolute; left: 0; width: 960px; } .half i:nth-child(1) { top: 0; height: 271px; background: ${AMBER}; } .half i:nth-child(2) { top: 270px; height: 501px; background: ${ORANGE}; } .half i:nth-child(3) { top: 770px; height: 310px; background: ${RUST}; }
    #name, #what { position: absolute; left: 0; right: 0; text-align: center; color: #f5e9cb; font-family: "Caprasimo", serif; white-space: nowrap; } #name { top: 340px; font-size: 310px; line-height: 1; } #what { top: 868px; font-size: 76px; line-height: 1.1; } #name span, #what span { display: inline-block; }`,
    `    <div class="half" id="title-l"><i></i><i></i><i></i></div>\n    <div class="half" id="title-r"><i></i><i></i><i></i></div>\n    <div id="name"><span>Your</span> <span>Turn</span></div>\n    <div id="what">${t.words.slice(4).map((w) => `<span>${w}</span>`).join(" ")}</div>`,
    `    const bars = ${JSON.stringify(bars)};
    for (const [side, from] of [["#title-l", "0% 50%"], ["#title-r", "100% 50%"]]) {
      gsap.set(side, { transformOrigin: from });
      tl.fromTo(side, { scaleX: 0.22 }, { scaleX: 1, duration: 0.25, ease: "power3.in" }, 0).fromTo(side, { scaleX: 1 }, { scaleX: 0.22, duration: 0.25, ease: "power3.out", immediateRender: false }, ${r(long - 0.27)});
      bars.forEach(([top, high, page], i) => { const bar = side + " i:nth-child(" + (i + 1) + ")", thin = { y: page - top, scaleY: 48 / high }; gsap.set(bar, { transformOrigin: "50% 0%" });
        tl.fromTo(bar, thin, { y: 0, scaleY: 1, duration: 0.42, ease: "power3.inOut" }, 0.2).fromTo(bar, { y: 0, scaleY: 1 }, { ...thin, duration: 0.42, ease: "power3.inOut", immediateRender: false }, ${r(out - 0.05)}); });
    }
    ${JSON.stringify([when(2), when(3)])}.forEach((at, i) => tl.fromTo(document.querySelectorAll("#name span")[i], { opacity: 0, y: 60, rotation: -3 }, { opacity: 1, y: 0, rotation: 0, duration: 0.45, ease: "back.out(1.6)" }, at - 0.06));
    ${JSON.stringify(t.words.slice(4).map((_, i) => when(i + 4)))}.forEach((at, i) => tl.fromTo(document.querySelectorAll("#what span")[i], { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none" }, at));
    tl.fromTo(["#name", "#what"], { opacity: 1 }, { opacity: 0, duration: 0.16, ease: "none", immediateRender: false }, ${r(out - 0.12)});`); }
// Between the lessons: the same three stripes run through the picture.
await file("reel", `#root i { position: absolute; left: 0; width: 1920px; height: 361px; } #reel-1 { top: 0; background: ${AMBER}; } #reel-2 { top: 360px; background: ${ORANGE}; } #reel-3 { top: 720px; background: ${RUST}; }`,
  `    <i id="reel-1"></i>\n    <i id="reel-2"></i>\n    <i id="reel-3"></i>`,
  `    [1, 2, 3].forEach((n, i) => tl.fromTo("#reel-" + n, { x: -1940 }, { x: 0, duration: 0.3, ease: "power3.in" }, i * 0.05).fromTo("#reel-" + n, { x: 0 }, { x: 1940, duration: 0.32, ease: "power3.out", immediateRender: false }, 0.42 + i * 0.05));`);
// The end: the poster from the third lesson grows out of the page's frame, and the band becomes the address.
await file("end", `#paper { position: absolute; left: 0; top: 0; width: 1920px; height: ${HIGH}px; background: ${STRIPES(360, 144)}, ${CREAM}; overflow: hidden; }
    #frame { position: absolute; left: 0; top: 0; width: 1920px; height: ${HIGH}px; overflow: hidden; } #frame img { position: absolute; left: 0; top: -92px; width: 1920px; height: 1224px; }
    #flood { position: absolute; left: 0; top: ${HIGH}px; width: 1920px; height: ${1080 - HIGH}px; background: ${ORANGE}; } #address { position: absolute; left: 0; right: 0; top: ${HIGH + 26}px; text-align: center; color: #fff6df; font: 400 104px/1 "Caprasimo", serif; } #free { position: absolute; left: 0; right: 0; top: ${HIGH + 146}px; text-align: center; color: #fff6df; font: 600 36px/1.2 "Jost", sans-serif; }`,
  `    <div id="paper"></div>\n    <div id="frame"><img id="end-poster" src="assets/poster.jpg" alt="" /></div>\n    <div id="flood"></div>\n    <div id="address">its-your-turn.pages.dev</div>\n    <div id="free">Free, no sign-in. The clicks are real, the voice is AI.</div>`,
  `    gsap.set("#frame", { transformOrigin: "50% 38.4%" }); gsap.set("#flood", { transformOrigin: "50% 100%" });
    tl.fromTo("#frame", { scale: 0.76, borderRadius: 24 }, { scale: 1, borderRadius: 0, duration: 0.7, ease: "power3.inOut" }, 0.1);
    tl.fromTo("#flood", { scaleY: 0 }, { scaleY: 1, duration: 0.4, ease: "power3.inOut" }, 4.0);
    tl.fromTo("#address", { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.45, ease: "back.out(1.4)" }, 4.25).fromTo("#free", { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none" }, 4.6);`);

const host = (id: string, src: string, start: number, lasts: number, z: number, track: number, kind = "graphics") => `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${src}.html" data-start="${r(start)}" data-duration="${r(lasts)}" data-track-index="${track}" data-track-kind="${kind}" data-width="1920" data-height="1080" style="z-index: ${z}"></div>`;
// Two mounts of one file need two files: a host, its scene and its timeline share one name.
for (const n of [1, 2]) await Bun.write(`${OUT}/compositions/reel${n}.html`, (await Bun.file(`${OUT}/compositions/reel.html`).text()).replaceAll('"reel"', `"reel${n}"`).replaceAll("reel-", `reel${n}-`)); await rm(`${OUT}/compositions/reel.html`);
await Bun.write(`${OUT}/index.html`, `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>Your Turn, the demo video</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      ${FONTS}
      * { margin: 0; padding: 0; box-sizing: border-box; } html, body { width: 1920px; height: 1080px; overflow: hidden; background: ${CREAM}; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${r(TOTAL)}" data-width="1920" data-height="1080">
${SCENES.map((s) => { const p = placed.get(s.id)!; return host(s.id, s.id, p.start, p.lasts, 1, 1); }).join("\n")}
${host("words", "words", 0, TOTAL, 2, 2, "captions")}
${host("title", "title", titleAt - LAP, TITLE + LAP * 2, 3, 3)}
${wipes.map((at, i) => host(`reel${i + 1}`, `reel${i + 1}`, at - 0.41, 0.86, 3, 3)).join("\n")}
${host("end", "end", endAt, END, 3, 1)}
${said.map((v) => `      <audio id="say-${v.id}" src="assets/said/${v.id}.wav" data-start="${v.at}" data-duration="${v.lasts}" data-track-index="10" data-volume="1"></audio>`).join("\n")}
${sounds.sort((a, b) => a.at - b.at).map((s, i) => `      <audio id="hear-${i + 1}-${s.file}" src="assets/sfx/${s.file}.mp3" data-start="${r(Math.max(0, s.at - PEAK[s.file] + 0.03))}" data-duration="${LONG[s.file]}" data-track-index="11" data-volume="${LOUD[s.file]}"></audio>`).join("\n")}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
await Bun.write(`${OUT}/hyperframes.json`, `${JSON.stringify({ $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", paths: { blocks: "compositions", components: "compositions/components", assets: "assets" }, authoringSkill: "hyperframes" }, null, 2)}\n`);
await Bun.write(`${OUT}/package.json`, `${JSON.stringify({ name: "your-turn-demo-video", private: true, type: "module", scripts: { check: "npx --yes hyperframes@0.10.78 check", render: "npx --yes hyperframes@0.10.78 render" } }, null, 2)}\n`);
for (const [id, p] of placed) console.log(`${p.start.toFixed(2).padStart(7)}  ${id.padEnd(8)} ${p.shots.map((s) => `${s.id} ${(p.start + s.start).toFixed(2)}`).join(", ")}`);
console.log(`${titleAt.toFixed(2).padStart(7)}  title\n${endAt.toFixed(2).padStart(7)}  end\n${TOTAL.toFixed(2).padStart(7)}  over`);
for (const [i, v] of said.entries()) if (said[i + 1] && v.at + v.lasts > said[i + 1].at - 0.05) console.log(`   ${v.id} still speaks when ${said[i + 1].id} begins, by ${(v.at + v.lasts - said[i + 1].at).toFixed(2)} s`);
for (const v of said) { const p = placed.get(v.scene); if (p && v.at + v.lasts > p.start + p.lasts) console.log(`   ${v.id} runs ${(v.at + v.lasts - p.start - p.lasts).toFixed(2)} s past its scene`); }
