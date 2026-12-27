// Test 1: build our own computer, open GIMP with the photo in it, and save it while it runs.
// Usage: bun spike/1-freeze.ts us     IMAGE=<name> uses an image that was built before.
import { now, run, sleep, start } from "./daytona";
import { LEVELS } from "../lessons/old-photo";
import { freeze } from "./freeze";
import { act } from "./lesson";

const file = (path: string) => Bun.file(`${import.meta.dir}/${path}`).text(), config = "/root/.config/GIMP/3.2", brush = "(brush-size 21)\n"; // small enough for a hair
await freeze("", ["spike/Dockerfile"], {
  [`${config}/gimprc`]: '(config-version "3.2.8")\n(show-welcome-dialog no)\n(check-updates no)\n(color-profile-policy keep)\n(undo-levels 200)\n(single-window-mode yes)\n', // without config-version GIMP thinks it was just updated, and opens its Welcome box all the same
  [`${config}/sessionrc`]: await file("../machine/gimp/sessionrc"), [`${config}/tool-options/gimp-heal-tool`]: brush, [`${config}/tool-options/gimp-paintbrush-tool`]: brush, [`${config}/tool-options/gimp-levels-tool`]: "(sample-merged no)\n",
  "/opt/lesson/hand.py": await file("hand.py"), "/opt/lesson/darkroom.py": await file("../machine/darkroom.py"),
}, async (m) => {
  // GIMP belongs to the darkroom: it opens the lesson's photo now, and a visitor's own later.
  await start(m, "cd /opt/lesson && exec python3 darkroom.py > /tmp/darkroom.log 2>&1");
  await start(m, "sleep 2; python3 /opt/lesson/darkroom.py /lesson/sails.jpg > /tmp/opened 2>&1");
  const t = now();
  while (!(await run(m, "cat /tmp/opened")).out.includes('"ok"')) {
    if (now() - t > 120_000) throw new Error("GIMP did not open: " + (await run(m, "tail -5 /tmp/opened /tmp/darkroom.log /tmp/gimp.log")).out);
    await sleep(1000);
  }
  // The Levels box opens once now, in its place beside the photo, so that it is quick when the teacher needs it.
  await act(m, ["move", 380, 640], ["click", 322, 65], ["wait", 0.9], ["click", 350, 251], ["place", "Levels", LEVELS.x, LEVELS.y], ["wait", 1], ["key", "esc"], ["wait", 0.5], ["move", 640, 690]);
}, /sails/i);
