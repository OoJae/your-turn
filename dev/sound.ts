// What the Audacity lesson's computer gets before Audacity opens, and how it opens. For dev/kit-computer.ts and for the workbench. dev/office.ts and dev/studio.ts do the same for LibreOffice and GIMP.
import { readdir } from "node:fs/promises";
import { now, run, sleep, start, type Machine } from "../spike/daytona";

const CONFIG = "/root/.config/audacity/audacity.cfg", DOOR = "/usr/lib/audacity/modules/mod-script-pipe.so"; // Audacity only opens it if its date is noted too
const root = `${import.meta.dir}/..`, bytes = (path: string) => Bun.file(`${root}/${path}`).bytes();
/** No welcome, no news and no question whether a voice is music, the teacher's eighteen decibels, and the door for the helper is open. */
const SETTINGS = `PrefsVersion=1.1.1r1
[Version]
Major=3
Minor=7
Micro=3
[GUI]
ShowSplashScreen=0
[Update]
DefaultUpdatesChecking=0
UpdateNoticeShown=1
[Effects/NoiseReduction]
Gain=18
[FileFormats]
MusicFileImportSettingChoice=No
[Module]
mod-script-pipe=1
[ModulePath]
mod-script-pipe=${DOOR}
[ModuleDateTime]
mod-script-pipe=`;
export async function files(lesson: string): Promise<Record<string, Uint8Array>> {
  const own = (await readdir(`${root}/machine/${lesson}`)).filter((f) => f.endsWith(".py"));
  return {
    [CONFIG]: new TextEncoder().encode(SETTINGS), "/lesson/tape.wav": await bytes(`machine/${lesson}/tape.wav`), "/opt/lesson/hand.py": await bytes("spike/hand.py"), "/opt/lesson/kit.py": await bytes("machine/audacity/kit.py"),
    ...Object.fromEntries(await Promise.all(own.map(async (f) => [`/opt/lesson/${f}`, await bytes(`machine/${lesson}/${f}`)] as const))),
  };
}
/** Opens the tape in Audacity, as large as the screen, with the helper beside it. */
export async function open(m: Machine) {
  await run(m, `rm -rf /tmp/audacity_script_pipe.* /var/tmp/audacity-* /root/.local/share/audacity; grep -q "^mod-script-pipe=2" ${CONFIG} || date -r ${DOOR} +%Y-%m-%dT%H:%M:%S >> ${CONFIG}`);
  const isUp = async () => { for (const t = now(); (await run(m, "test -p /tmp/audacity_script_pipe.to.0 && xdotool search --class audacity")).code; await sleep(1000)) if (now() - t > 90_000) throw new Error("Audacity did not open: " + (await run(m, "tail -n 5 /tmp/audacity.log")).out); await sleep(3000); };
  if ((await run(m, "test -s /root/.config/audacity/pluginregistry.cfg")).code) { await start(m, "exec audacity > /tmp/audacity.log 2>&1"); await isUp(); await run(m, "pkill -9 audacity; sleep 1; rm -rf /tmp/audacity_script_pipe.* /var/tmp/audacity-*"); } // the first time it only writes down what modules there are, and nobody answers at the door
  await start(m, "exec audacity > /tmp/audacity.log 2>&1"); await isUp();
  await run(m, `cd /opt/lesson && DISPLAY=:99 python3 hand.py '[["fill","audacity"],["wait",1]]'`);
  await start(m, "cd /opt/lesson && exec python3 kit.py > /tmp/helper.log 2>&1"); await sleep(1000);
  const said = await run(m, `python3 -c "
import json, socket
with socket.create_connection(('127.0.0.1', 5902), 40) as s:
    s.sendall(json.dumps({'do': 'again'}).encode() + b'\\n'); print(s.makefile().readline())"`, 45_000);
  if (!said.out.includes('"ok"')) throw new Error(`the tape did not open: ${said.out} ${(await run(m, "tail -n 5 /tmp/helper.log")).out}`);
}
