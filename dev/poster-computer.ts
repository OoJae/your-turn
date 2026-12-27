// Builds the computer for the lesson "Put a word behind a sail": GIMP with the restored photo, its tools and its list of layers, saved while it runs.
// Usage: bun dev/poster-computer.ts us     IMAGE=<name> uses an image that was built before. Costs one or two cents.
import { now, run, sleep, start } from "../spike/daytona";
import { LASSO, SIZE } from "../lessons/poster";
import { freeze } from "../spike/freeze";
import { act, type Step } from "../spike/lesson";

const root = `${import.meta.dir}/..`, file = (path: string) => Bun.file(`${root}/${path}`).text(), config = "/root/.config/GIMP/3.2", font = "/tmp/caprasimo.woff2";
await freeze("-poster", ["spike/Dockerfile", "machine/poster/Dockerfile"], {
  [`${config}/gimprc`]: '(config-version "3.2.8")\n(show-welcome-dialog no)\n(check-updates no)\n(color-profile-policy keep)\n(undo-levels 200)\n(single-window-mode yes)\n(layer-preview-size extra-large)\n',
  [`${config}/sessionrc`]: await file("machine/poster/sessionrc"), [`${config}/tool-options/gimp-move-tool`]: "(move-current yes)\n",
  "/opt/lesson/hand.py": await file("spike/hand.py"), "/opt/lesson/darkroom.py": await file("machine/darkroom.py"), "/opt/lesson/photo.py": await file("machine/poster/photo.py"),
  [font]: await Bun.file(`${root}/node_modules/@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2`).bytes(),
}, async (m) => {
  // The page's own typeface. A program can't use the packed kind that a web page gets. Its licence is the SIL Open Font License.
  const made = await run(m, `python3 -c "from fontTools import ttLib; f = ttLib.TTFont('${font}'); f.flavor = None; f.save('/usr/share/fonts/truetype/caprasimo.ttf')" && fc-cache && python3 /opt/lesson/photo.py /lesson/large.jpg /lesson/photo.png`, 55_000);
  if (made.code !== 0) throw new Error(`the photo or the letters weren't made: ${made.out}`);
  await start(m, "cd /opt/lesson && exec python3 darkroom.py > /tmp/darkroom.log 2>&1");
  await start(m, "sleep 2; python3 /opt/lesson/darkroom.py /lesson/photo.png > /tmp/opened 2>&1");
  for (const t = now(); !(await run(m, "cat /tmp/opened")).out.includes('"ok"'); await sleep(1000)) if (now() - t > 120_000) throw new Error("GIMP did not open: " + (await run(m, "tail -5 /tmp/opened /tmp/darkroom.log /tmp/gimp.log")).out);
  const named = await run(m, `cd /opt/lesson && python3 -c "import darkroom; darkroom.fu(f'(gimp-item-set-name {darkroom.layers()[0]} \\"Photo\\")')"`); if (named.code) throw new Error(`the layer kept its name: ${named.out}`);
  // The Text tool gets the page's orange, its typeface and its size now, and no bar of its own over the photo. The film is about something else.
  const typing = (text: string): Step[] => [["key", "ctrl+a"], ...[...text].map((c): Step => ["key", c === c.toLowerCase() ? c : `shift+${c.toLowerCase()}`])];
  await act(m, ["key", "t"], ["wait", 0.6], ["click", 789, 248], ["wait", 0.8], ["click", 1013, 198], ["wait", 1.2], ["double", 790, 467], ["wait", 0.2], ...typing("d4501a"), ["key", "enter"], ["wait", 0.4], ["click", 875, 565], ["wait", 0.6]); // the box with the colours
  await act(m, ["click", 1000, 323], ["wait", 0.3], ...typing("Capras"), ["wait", 0.9], ["click", 915, 350], ["wait", 0.6], ["double", 835, 353], ["wait", 0.2], ...typing(String(SIZE)), ["key", "enter"], ["wait", 0.5]);
  await act(m, ["click", 780, 408], ["wait", 0.4], ["click", 827, 248], ["wait", 0.5], ["click", ...LASSO], ["wait", 0.5], ["move", 640, 690], ["wait", 0.5]);
}, /photo/i);
