// The teacher's steps, done with a real mouse on the cloud computer, up to "Your turn". Saves that moment, then tries the lesson on copies of it.
// Usage: bun spike/teacher.ts us     Afterwards, time the lesson's own click: LESSON=1 bun spike/us.ts us 40 19,40
import { act, JACKET, OK, SAIL, STAGES } from "./lesson";
import { api, desktopReady, region, remove, restore, run, save, screenshot, waitFor, windows, type Machine } from "./daytona";

const S = `${import.meta.dir}/results`, base = await Bun.file(`${S}/base-${region}.json`).json();
const shot = async (m: Machine, name: string) => Bun.write(`${S}/turn-${name}.png`, await screenshot(m));

const m = await restore(base.snapshot, 600);
let snapshot = "";
try {
  await desktopReady(m);
  await act(m, ...Object.values(STAGES).flat());
  const titles = await windows(m);
  await shot(m, "0-your-turn");
  if (!titles.includes("Levels")) throw new Error("the Levels box is gone");
  const s = await api("POST", `/sandboxes/${m.id}/snapshots`, { name: `your-turn-s0-turn-${region}-${Date.now()}` });
  snapshot = (await waitFor(`/snapshots/${s.id}`, "ready", 120_000)).name ?? s.name;
  await save(`turn-${region}`, { region, persistent: false, snapshot, titles });
} finally { await remove(m); }

// Two visitors try it: one gets it right at once, one clicks the jacket first.
await Promise.all([["right", [SAIL]], ["wrong-first", [JACKET, SAIL]]].map(async ([who, spots]) => {
  const v = await restore(snapshot, 600);
  try {
    await desktopReady(v);
    let i = 1;
    for (const [x, y] of spots as number[][]) { await act(v, ["click", x, y], ["wait", 1.2]); await shot(v, `${who}-${i++}`); }
    await act(v, ["click", OK[0], OK[1]], ["wait", 1.5]); await shot(v, `${who}-${i++}-ok`);
    await run(v, "xdotool key ctrl+z; sleep 1.2"); await shot(v, `${who}-${i++}-undo`);
  } finally { await remove(v); }
}));
console.log("saved", snapshot);
