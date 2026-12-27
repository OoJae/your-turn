// Builds a lesson's own computer, opens its program, and saves the computer while it runs. Every film of that lesson starts from there.
import { api, ARCH, DESK, explain, imageHome, newDesk, now, passing, put, region, remove, run, save, screenshot, sleep, start, waitFor, windows, type Machine } from "./daytona";
import { difference } from "./picture";

const at = (path: string) => Bun.file(`${import.meta.dir}/../${path}`).text();
/** Takes away Daytona's dock, desktop icons, file manager and keyboard shortcuts: they lead to a terminal, and the dock comes and goes by itself.
 *  A program takes its letter sizes and colours from one of them, and would keep them after that one is gone. So this comes before the program. */
export async function tidy(m: Machine) {
  const paint = Buffer.from(await at("machine/desk.py")).toString("base64");
  const r = await run(m, `for w in xfce4-panel xfdesktop4 xfsettingsd thunar; do pkill -f "[l]ibexec/$w"; done; sleep 1; pgrep -f "[l]ibexec/(xfce4-panel|xfdesktop4|xfsettingsd|thunar)" && exit 9; echo ${paint} | base64 -d | python3 -`);
  if (r.code) throw new Error(`could not tidy the desktop: ${r.out}`);
}

/** `kind` names the computer: "" for the photo lesson, "-list" for the list, "-poster" for the poster. `dockerfile`: one or more pieces of a recipe. `open` starts the program and gets it ready; `alone` is the title of the only window that may be open. IMAGE=<name> uses an image that was built before. */
export async function freeze(kind: string, dockerfile: string[], files: Record<string, string | Uint8Array>, open: (m: Machine) => Promise<void>, alone: RegExp) {
  const stamp = process.env.STAMP ?? new Date().toISOString().slice(0, 16).replace(/\D/g, "");
  const image = process.env.IMAGE ?? `your-turn-desk${kind}-${region}-${stamp}`, snapshot = `your-turn-s0${kind}-${region}-${stamp}`, note = `base${kind}-${region}`, shot = `spike/results/${note}.png`;
  let m: Machine | undefined, result: Record<string, unknown> | undefined;
  try {
    let t = now();
    let imageBytes: number | undefined, buildSeconds: number | undefined;
    if (!process.env.IMAGE) {
      const op = await api("POST", "/images", { name: image, region_id: imageHome, cpu_arch: ARCH, dockerfile: (await Promise.all(dockerfile.map(at))).join("\n") });
      console.log(`building ${image} ...`);
      imageBytes = (await waitFor(`/images/${op.id}`, "ready", 20 * 60_000)).bytes;
      buildSeconds = Math.round((now() - t) / 1000);
      console.log(`image ready in ${buildSeconds} s`);
    }

    m = await newDesk({ image });
    await run(m, 'for w in xfce4-panel xfdesktop4 xfsettingsd; do for i in $(seq 40); do pgrep -f "[l]ibexec/$w" > /dev/null && break; sleep 0.25; done; done; sleep 1', 40_000);
    await tidy(m); // before the program starts, and once more later, for latecomers
    await Promise.all(Object.entries({ ...files, "/opt/lesson/door.py": await at("machine/door.py") }).map(([path, text]) => put(m!, path, text)));
    await open(m);
    await tidy(m);
    await run(m, "rm -f /tmp/hand.py /tmp/opened");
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
    const titles = await windows(m), popUps = titles.filter((w) => !alone.test(w));
    await Bun.write(`${import.meta.dir}/../${shot}`, before);
    if (popUps.length || !titles.length) throw new Error(`the program isn't alone on the screen: ${popUps.join(", ")}. Look at ${shot}`);
    if (still < 3) throw new Error("the program opened, but its screen never stood still for 3 seconds");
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
  if (!result) return;
  console.log(result);
  await save(note, result);
  console.log(`Look at ${shot} before going on: is the program open, clean and free of pop-ups?`);
}
