// Test 1: build our own computer, open GIMP with the photo in it, and save it while it runs.
// Usage: bun spike/1-freeze.ts us     IMAGE=<name> uses an image that was built before.
import { api, ARCH, DESK, explain, imageHome, newDesk, now, passing, put, region, remove, run, save, screenshot, sleep, start, waitFor, windows, type Machine } from "./daytona";
import { LEVELS } from "../lessons/old-photo";
import { act } from "./lesson";
import { difference } from "./picture";

const stamp = process.env.STAMP ?? new Date().toISOString().slice(0, 16).replace(/\D/g, "");
const image = process.env.IMAGE ?? `your-turn-desk-${region}-${stamp}`, snapshot = `your-turn-s0-${region}-${stamp}`;
let m: Machine | undefined, result: Record<string, unknown> | undefined;

try {
  let t = now();
  let imageBytes: number | undefined, buildSeconds: number | undefined;
  if (!process.env.IMAGE) {
    const op = await api("POST", "/images", { name: image, region_id: imageHome, cpu_arch: ARCH, dockerfile: await Bun.file(`${import.meta.dir}/Dockerfile`).text() });
    console.log(`building ${image} ...`);
    imageBytes = (await waitFor(`/images/${op.id}`, "ready", 20 * 60_000)).bytes;
    buildSeconds = Math.round((now() - t) / 1000);
    console.log(`image ready in ${buildSeconds} s`);
  }

  m = await newDesk({ image });
  // Take away Daytona's dock, desktop icons, file manager and keyboard shortcuts: they lead to a terminal, and the dock comes and goes by itself.
  // Before GIMP starts, because it takes its letter sizes from one of them, and would keep them after that one is gone. Once more later, for latecomers.
  const paint = Buffer.from(await Bun.file(`${import.meta.dir}/../machine/desk.py`).text()).toString("base64");
  const tidy = async () => {
    const r = await run(m!, `for w in xfce4-panel xfdesktop4 xfsettingsd thunar; do pkill -f "[l]ibexec/$w"; done; sleep 1; pgrep -f "[l]ibexec/(xfce4-panel|xfdesktop4|xfsettingsd|thunar)" && exit 9; echo ${paint} | base64 -d | python3 -`);
    if (r.code) throw new Error(`could not tidy the desktop: ${r.out}`);
  };
  await run(m, 'for w in xfce4-panel xfdesktop4 xfsettingsd; do for i in $(seq 40); do pgrep -f "[l]ibexec/$w" > /dev/null && break; sleep 0.25; done; done; sleep 1', 40_000);
  await tidy();
  const file = (path: string) => Bun.file(`${import.meta.dir}/${path}`).text(), config = "/root/.config/GIMP/3.2", brush = "(brush-size 21)\n"; // small enough for a hair
  const files = {
    [`${config}/gimprc`]: '(config-version "3.2.8")\n(show-welcome-dialog no)\n(check-updates no)\n(color-profile-policy keep)\n(undo-levels 200)\n(single-window-mode yes)\n', // without config-version GIMP thinks it was just updated, and opens its Welcome box all the same
    [`${config}/sessionrc`]: await file("../machine/gimp/sessionrc"), [`${config}/tool-options/gimp-heal-tool`]: brush, [`${config}/tool-options/gimp-paintbrush-tool`]: brush, [`${config}/tool-options/gimp-levels-tool`]: "(sample-merged no)\n",
    "/opt/lesson/hand.py": await file("hand.py"), "/opt/lesson/darkroom.py": await file("../machine/darkroom.py"), "/opt/lesson/door.py": await file("../machine/door.py"),
  };
  await Promise.all(Object.entries(files).map(([path, text]) => put(m!, path, text)));
  // GIMP belongs to the darkroom: it opens the lesson's photo now, and a visitor's own later.
  await start(m, "cd /opt/lesson && exec python3 darkroom.py > /tmp/darkroom.log 2>&1");
  await start(m, "sleep 2; python3 /opt/lesson/darkroom.py /lesson/sails.jpg > /tmp/opened 2>&1");
  t = now();
  while (!(await run(m, "cat /tmp/opened")).out.includes('"ok"')) {
    if (now() - t > 120_000) throw new Error("GIMP did not open: " + (await run(m, "tail -5 /tmp/opened /tmp/darkroom.log /tmp/gimp.log")).out);
    await sleep(1000);
  }
  // The Levels box opens once now, in its place beside the photo, so that it is quick when the teacher needs it.
  await act(m, ["move", 380, 640], ["click", 322, 65], ["wait", 0.9], ["click", 350, 251], ["place", "Levels", LEVELS.x, LEVELS.y], ["wait", 1], ["key", "esc"], ["wait", 0.5], ["move", 640, 690]);
  await tidy();
  await run(m, "rm /tmp/hand.py /tmp/opened");
  // Our own screen server. Daytona's (x11vnc) crashes about 9 seconds after a visitor connects, on some saved computers every single time.
  await start(m, "exec X0tigervnc -display :99 -rfbport 5901 -localhost=1 -SecurityTypes None -AlwaysShared -AcceptSetDesktopSize=0 -SendPrimary=0 -SetPrimary=0 -SendCutText=0 -AcceptCutText=0 > /tmp/tiger.log 2>&1");
  await start(m, "cd /opt/lesson && exec python3 door.py > /tmp/door.log 2>&1");
  // Save only once the screen has stopped changing.
  let before = await screenshot(m), still = 0;
  for (let i = 0; i < 40 && still < 3; i++) {
    await sleep(1000);
    const next = await screenshot(m);
    still = difference(before, next) < 0.0005 ? still + 1 : 0;
    before = next;
  }
  const titles = await windows(m);
  const popUps = titles.filter((w) => !/sails/i.test(w));
  await Bun.write(`${import.meta.dir}/results/base-${region}.png`, before);
  if (popUps.length) throw new Error(`GIMP isn't alone on the screen: ${popUps.join(", ")}. Look at spike/results/base-${region}.png`);
  if (still < 3) throw new Error("GIMP opened, but its screen never stood still for 3 seconds");
  const { persistent, cpu, cores_max, memory_mib, memory_max_mib } = DESK;
  const usedMiB = Number((await run(m, "awk '/MemTotal/{t=$2} /MemAvailable/{a=$2} END{print int((t-a)/1024)}' /proc/meminfo")).out.trim());
  t = now();
  const s = await api("POST", `/sandboxes/${m.id}/snapshots`, { name: snapshot });
  const snap = await waitFor(`/snapshots/${s.id}`, "ready", 5 * 60_000);
  result = {
    region, persistent, image, imageBytes, buildSeconds, snapshot, saveSeconds: Math.round((now() - t) / 1000), memoryBytes: snap.memory_bytes, diskBytes: snap.disk_bytes,
    size: { cpu, cores_max, memory_mib, memory_max_mib }, usedMiB, titles, stillScreen: still >= 3,
  };
} catch (e) {
  console.error(passing(e) ? `TRY AGAIN: Daytona was busy or slow, which says nothing about the idea. ${(e as Error).message}` : explain(e));
  process.exitCode = 1;
} finally {
  if (m) await remove(m);
}

if (result) {
  console.log(result);
  await save(`base-${region}`, result);
  console.log(`Look at spike/results/base-${region}.png before going on: is GIMP open, clean and free of pop-ups?`);
}
