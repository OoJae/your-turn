// What every GIMP lesson's computer on the shelf gets before GIMP opens, and how it opens. For dev/kit-computer.ts and for the workbench. dev/office.ts does the same for LibreOffice.
import { readdir } from "node:fs/promises";
import { now, run, sleep, start, type Machine } from "../spike/daytona";

const root = `${import.meta.dir}/..`, bytes = (path: string) => Bun.file(`${root}/${path}`).bytes(), text = (words: string) => new TextEncoder().encode(words), FONT = "/tmp/caprasimo.woff2", CONFIG = "/root/.config/GIMP/3.2";
export async function files(lesson: string): Promise<Record<string, Uint8Array>> {
  const own = (await readdir(`${root}/machine/${lesson}`)).filter((f) => /\.(py|png|jpg)$/.test(f));
  return {
    [`${CONFIG}/gimprc`]: text('(config-version "3.2.8")\n(show-welcome-dialog no)\n(check-updates no)\n(color-profile-policy keep)\n(undo-levels 200)\n(single-window-mode yes)\n'),
    [`${CONFIG}/tool-options/gimp-move-tool`]: text("(move-current yes)\n"), // it moves the chosen layer, and not the one under the mouse
    [`${CONFIG}/tool-options/gimp-operation-tool`]: text("(sample-merged no)\n"), // the dropper reads the layer as it was, and not what the last click made of it
    [`${CONFIG}/sessionrc`]: await bytes(`machine/${lesson}/sessionrc`), "/opt/lesson/hand.py": await bytes("spike/hand.py"), "/opt/lesson/darkroom.py": await bytes("machine/darkroom.py"), "/opt/lesson/kit.py": await bytes("machine/gimp/kit.py"),
    [FONT]: await bytes("node_modules/@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2"), ...Object.fromEntries(await Promise.all(own.map(async (f) => [`/opt/lesson/${f}`, await bytes(`machine/${lesson}/${f}`)] as const))),
  };
}
/** Makes the lesson's pictures, and opens them in GIMP. */
export async function open(m: Machine) {
  const made = await run(m, `python3 -c "from fontTools import ttLib; f = ttLib.TTFont('${FONT}'); f.flavor = None; f.save('/usr/share/fonts/truetype/caprasimo.ttf')" && fc-cache && rm -f /tmp/opened && cd /opt/lesson && python3 lesson.py /lesson`, 55_000);
  if (made.code) throw new Error(`the pictures weren't made: ${made.out}`);
  await start(m, "cd /opt/lesson && exec python3 kit.py > /tmp/helper.log 2>&1");
  await start(m, "sleep 2; python3 /opt/lesson/kit.py open > /tmp/opened 2>&1");
  for (const t = now(); !(await run(m, "cat /tmp/opened")).out.includes('"ok"'); await sleep(1000)) if (now() - t > 120_000 || (await run(m, "cat /tmp/opened")).out.includes('"no"')) throw new Error("GIMP did not open: " + (await run(m, "tail -5 /tmp/opened /tmp/helper.log /tmp/gimp.log")).out);
}
