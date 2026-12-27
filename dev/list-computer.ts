// Builds the computer for the lesson "Sort a list": LibreOffice with the guest list open, saved while it runs.
// Usage: bun dev/list-computer.ts us     IMAGE=<name> uses an image that was built before. Costs about one cent.
import { now, run, sleep, start, windows } from "../spike/daytona";
import { freeze } from "../spike/freeze";
import { CANCEL, FIRST, LETTER, SORT } from "../lessons/guest-list";
import { act } from "../spike/lesson";

const file = (name: string) => Bun.file(`${import.meta.dir}/../machine/list/${name}`).text();
await freeze("-list", ["machine/list/Dockerfile"], { "/root/.config/libreoffice/4/user/registrymodifications.xcu": await file("settings.xcu"), "/opt/lesson/guests.py": await file("guests.py") }, async (m) => {
  const made = await run(m, "python3 /opt/lesson/guests.py /lesson/guests.ods");
  if (made.code) throw new Error(`the guest list wasn't written: ${made.out}`);
  await start(m, "exec soffice --norestore --nologo --calc /lesson/guests.ods > /tmp/office.log 2>&1");
  for (const t = now(); !(await windows(m)).some((w) => /guests/.test(w)); await sleep(1000)) if (now() - t > 90_000) throw new Error("LibreOffice did not open: " + (await run(m, "tail -5 /tmp/office.log")).out);
  await sleep(4000);
  // The whole screen, and no sidebar. Then the question opens once and is cancelled, so that it is quick when the teacher needs it.
  await act(m, ["fill", "libreoffice-calc"], ["wait", 1.5], ["key", "ctrl+F5"], ["wait", 1.5], ["click", ...LETTER], ["wait", 0.5], ["click", ...SORT], ["wait", 2]);
  await act(m, ["click", ...CANCEL], ["wait", 0.8], ["click", ...FIRST], ["wait", 0.3], ["move", 1120, 600], ["wait", 1]);
}, /guests/);
