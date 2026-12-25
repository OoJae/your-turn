// Test 7: does the lesson come out the same every time? Plays the teacher's part on fresh computers and compares each stage with the first run,
// which stands in for the film. Usage: bun spike/7-replay.ts us [replays]
import { act, STAGES } from "./lesson";
import { desktopReady, passing, region, remove, restore, roomFor, save, screenshot } from "./daytona";
import { difference } from "./picture";

const runs = Number(process.argv[3] ?? 50), S = `${import.meta.dir}/results`, SAME = 0.002; // at most 0.2% of the screen may differ (the clock changes too)
const { snapshot } = await Bun.file(`${S}/base-${region}.json`).json();
type Row = { shots: Buffer[]; error?: string; busy?: boolean };

async function play(): Promise<Row> {
  const row: Row = { shots: [] };
  let m;
  try {
    m = await restore(snapshot, 300);
    await desktopReady(m);
    for (const steps of Object.values(STAGES)) { await act(m, ...steps); row.shots.push(await screenshot(m)); }
  } catch (e) { row.error = (e as Error).message; row.busy = passing(e); } finally { if (m) await remove(m); }
  return row;
}

const film = await play();
if (film.error) throw new Error(`the film itself failed: ${film.error}`);
for (const [i, s] of film.shots.entries()) await Bun.write(`${S}/film-${i + 1}.png`, s);
const names = Object.keys(STAGES), misses: { run: number; stage: string; differs: number }[] = [], worst = names.map(() => 0), errors: string[] = [];
let points = 0, same = 0, busy = 0;
for (let i = 0; i < runs; i += 10) {
  await roomFor(80);
  for (const [k, r] of (await Promise.all(Array.from({ length: Math.min(10, runs - i) }, play))).entries()) {
    if (r.busy) { busy++; continue; }
    if (r.error) errors.push(r.error);
    for (const [n, stage] of names.entries()) {
      points++;
      const d = r.shots[n] ? difference(film.shots[n], r.shots[n]) : 1;
      worst[n] = Math.max(worst[n], d);
      if (d <= SAME) same++; else { misses.push({ run: i + k + 1, stage, differs: Number(d.toFixed(4)) }); if (r.shots[n] && misses.length <= 5) await Bun.write(`${S}/replay-miss-${misses.length}.png`, r.shots[n]); }
    }
  }
}
const share = points ? (100 * same) / points : 0;
const summary = { region, replays: runs - busy, busy, points, matched: `${share.toFixed(1)}%`, verdict: !points ? "TRY AGAIN" : share >= 98 ? "PASS" : share < 90 ? "STOP" : "IN BETWEEN",
  worst: Object.fromEntries(names.map((n, k) => [n, Number(worst[k].toFixed(5))])), misses: misses.slice(0, 20), errors: errors.slice(0, 5) };
await save(`replay-${region}`, summary);
console.log(summary);
