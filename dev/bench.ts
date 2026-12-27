// A workbench: one real computer that stays open while a new lesson is worked out, so that each look costs nothing extra. About 20 cents an hour of the free credit.
// Usage: bun dev/bench.ts us new office          from the image of machine/office. It goes by itself after 30 minutes
//        bun dev/bench.ts us from <snapshot>      from a saved computer
//        bun dev/bench.ts us do '[["click",10,20],["wait",1]]' look.png     the teacher's hand, then a picture of the screen
//        bun dev/bench.ts us office picture writer /lesson/flyer.fodt look.png     a LibreOffice lesson opens in it
//        bun dev/bench.ts us studio sign look.png     a GIMP lesson opens in it (from: new gimp)
//        bun dev/bench.ts us sound hiss look.png      the Audacity lesson opens in it (from: new audacity)
//        bun dev/bench.ts us sh 'ls /lesson'      any command in it
//        bun dev/bench.ts us put <file> <path>    a file of this Mac
//        bun dev/bench.ts us end      BENCH=2 in front of any of these: a second one beside the first
import { desktopReady, newDesk, put, region, remove, restore, run, screenshot, start, type Machine } from "../spike/daytona";
import { tidy } from "../spike/freeze";
import { act } from "../spike/lesson";
import { files, open } from "./office";
import * as sound from "./sound";
import * as studio from "./studio";

const NOTE = `${import.meta.dir}/../spike/results/bench${process.env.BENCH ?? ""}.json`, [, , , what, ...args] = process.argv, seconds = Number(process.env.MINUTES ?? 30) * 60;
const mine = async (): Promise<Machine> => Bun.file(NOTE).json().catch(() => { throw new Error("nothing is on the workbench. Begin with: new office"); });
const look = async (m: Machine, file?: string) => { if (file) { await Bun.write(file, await screenshot(m)); console.log(file); } };
if (what === "new" || what === "from") {
  const m = what === "new" ? await newDesk({ image: (await Bun.file(`${import.meta.dir}/../spike/results/image-${args[0]}-${region}.json`).json()).image }, seconds) : await restore(args[0], seconds);
  await desktopReady(m); await Bun.write(NOTE, JSON.stringify(m)); console.log("ready");
} else if (what === "office") {
  const m = await mine(), [lesson, kind, file, picture] = args;
  for (const [path, data] of Object.entries(await files(lesson))) await put(m, path, data);
  await run(m, "pkill -f office.py; pkill -f soffice; sleep 1"); await tidy(m); await open(m, kind, file); await look(m, picture);
} else if (what === "studio") {
  const m = await mine(), [lesson, picture] = args; for (const [path, data] of Object.entries(await studio.files(lesson))) await put(m, path, data);
  await run(m, "pkill -f kit.py; pkill -9 -f /opt/gimp; sleep 1"); await tidy(m); await studio.open(m); await look(m, picture);
} else if (what === "sound") {
  const m = await mine(), [lesson, picture] = args; for (const [path, data] of Object.entries(await sound.files(lesson))) await put(m, path, data);
  await run(m, "pkill -f kit.py; pkill -9 audacity; sleep 1"); await tidy(m); await sound.open(m); await look(m, picture);
} else if (what === "do") { const m = await mine(); await act(m, ...JSON.parse(args[0])); await look(m, args[1]); }
else if (what === "sh") { const r = await run(await mine(), args[0], 50_000); console.log(r.out.trim().slice(-Number(process.env.TAIL ?? 4000)), r.code ? `\nit ended with ${r.code}` : ""); }
else if (what === "start") { await start(await mine(), args[0]); }
else if (what === "put") for (let i = 0; i < args.length; i += 2) await put(await mine(), args[i + 1], await Bun.file(args[i]).bytes());
else if (what === "end") { await remove(await mine()); await Bun.$`rm ${NOTE}`.quiet(); console.log("gone"); }
else console.log(`see the top of dev/bench.ts, ${region}`);
