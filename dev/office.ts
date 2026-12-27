// What every LibreOffice lesson's computer gets before its program opens, and how the program opens. For dev/kit-computer.ts and for the workbench.
import { readdir } from "node:fs/promises";
import { now, put, run, sleep, start, windows, type Machine } from "../spike/daytona";

const root = `${import.meta.dir}/..`, bytes = (path: string) => Bun.file(`${root}/${path}`).bytes(), FONT = "/tmp/caprasimo.woff2";
/** The files of machine/<lesson>, and the ones that all these lessons share. */
export async function files(lesson: string): Promise<Record<string, Uint8Array>> {
  const own = (await readdir(`${root}/machine/${lesson}`)).filter((f) => /\.(py|png|jpg)$/.test(f));
  return {
    "/root/.config/libreoffice/4/user/registrymodifications.xcu": await bytes("machine/office/settings.xcu"), "/opt/lesson/hand.py": await bytes("spike/hand.py"), "/opt/lesson/office.py": await bytes("machine/office/office.py"),
    [FONT]: await bytes("node_modules/@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2"), ...Object.fromEntries(await Promise.all(own.map(async (f) => [`/opt/lesson/${f}`, await bytes(`machine/${lesson}/${f}`)] as const))),
  };
}
/** Writes the lesson's document and opens it, as large as the screen, with the helper beside it. `kind`: writer, calc, draw or impress. */
export async function open(m: Machine, kind: string, file: string) {
  const made = await run(m, `python3 -c "from fontTools import ttLib; f = ttLib.TTFont('${FONT}'); f.flavor = None; f.save('/usr/share/fonts/truetype/caprasimo.ttf')" && fc-cache && cd /opt/lesson && python3 lesson.py ${file}`, 55_000);
  if (made.code) throw new Error(`the document wasn't written: ${made.out}`);
  await start(m, `exec soffice --norestore --nologo --${kind} '--accept=socket,host=127.0.0.1,port=2002;urp;' ${file} > /tmp/office.log 2>&1`);
  const name = file.split("/").at(-1)!.replace(/\.\w+$/, "");
  for (const t = now(); !(await windows(m)).some((w) => w.includes(name)); await sleep(1000)) if (now() - t > 90_000) throw new Error("LibreOffice did not open: " + (await run(m, "tail -5 /tmp/office.log")).out);
  await sleep(4000);
  const settled = await run(m, `cd /opt/lesson && python3 -c "import lesson, office; desk = office.Desk(); hasattr(lesson, 'settle') and lesson.settle(desk); office.keep(desk)"`, 30_000); if (settled.code) throw new Error(`the lesson didn't settle: ${settled.out}`); // some lessons put the window in order first
  await start(m, "cd /opt/lesson && exec python3 office.py > /tmp/helper.log 2>&1");
}
