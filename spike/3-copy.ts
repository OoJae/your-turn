// Test 3: can we copy a visitor's running computer, press a button in the copy, and show the result, without a freeze?
// Usage: bun spike/3-copy.ts us [runs]
import { copy, desktopReady, internetBlocked, now, passing, pct, region, remove, restore, roomFor, save, screenshot, sleep, tool, type Machine } from "./daytona";
import { difference } from "./picture";
import { ESCAPE, F10, openView } from "./view";

const runs = Number(process.argv[3] ?? 10);
const { snapshot, persistent } = await Bun.file(`${import.meta.dir}/results/base-${region}.json`).json();

if (persistent === false) { console.error("Only persistent machines can be copied. First run: PERSISTENT=1 bun spike/1-freeze.ts " + region); process.exit(1); }

async function one(i: number) {
  const row: Record<string, unknown> = { i }, mine: Machine[] = [];
  try {
    const visitor = await restore(snapshot);
    mine.push(visitor);
    await desktopReady(visitor);
    const view = await openView(visitor);
    await view.picture();
    await view.answer(() => view.key(F10)); // now the visitor's screen differs from the saved one
    await sleep(800);
    const theirs = await screenshot(visitor);
    const calm: number[] = [], during: number[] = [];
    for (let k = 0; k < 20; k++) { calm.push(await view.ping()); await sleep(50); }

    // Keep asking the visitor's machine for a pixel while it is copied. A freeze shows up as one slow reply.
    let copying = true;
    const watching = (async () => { while (copying) { during.push(await view.ping()); await sleep(20); } })();
    const t = now();
    try {
      const twin = await copy(visitor);
      mine.push(twin);
      row.copyMs = Math.round(now() - t);
      await desktopReady(twin, 20_000);
      const before = await screenshot(twin);
      row.sameScreen = difference(theirs, before) <= 0.01;
      await tool(twin, "POST", "/computeruse/keyboard/key", { key: "Escape" });
      await sleep(300);
      row.pressWorked = difference(before, await screenshot(twin)) > 0.002;
      row.labelMs = Math.round(now() - t);
      row.blocked = await internetBlocked(twin);
    } finally {
      copying = false;
      await watching;
    }
    row.visitorUntouched = difference(theirs, await screenshot(visitor)) <= 0.01;
    row.usualReplyMs = Math.round(pct(calm, 50));
    row.longestFreezeMs = Math.round(Math.max(...during) - pct(calm, 50));
    view.key(ESCAPE);
    view.close();
  } catch (e) {
    row.error = (e as Error).message;
    row.busy = passing(e);
  } finally {
    await Promise.all(mine.map(remove));
  }
  console.log(row);
  return row;
}

const rows: Record<string, unknown>[] = [];
for (let i = 0; i < runs; i += 5) { await roomFor(60); rows.push(...(await Promise.all(Array.from({ length: Math.min(5, runs - i) }, (_, k) => one(i + k + 1))))); }
const sound = rows.filter((r) => !r.error && r.sameScreen && r.pressWorked && r.visitorUntouched && r.blocked);
const label = sound.length ? pct(sound.map((r) => r.labelMs as number), 95) : Infinity, freeze = sound.length ? pct(sound.map((r) => r.longestFreezeMs as number), 95) : Infinity;
const wrong = rows.filter((r) => !sound.includes(r) && !r.busy).length;
const verdict = !wrong && sound.length < rows.length ? `TRY AGAIN: Daytona was busy or slow for ${rows.length - sound.length} of ${rows.length}, which says nothing about the idea`
  : wrong ? `NOT PASSED: ${wrong} of ${rows.length} copies were wrong or failed. Read the rows.`
  : label > 5000 ? "STOP: labels only work before the visitor changes anything" : label <= 3000 && freeze <= 300 ? "PASS" : "IN BETWEEN: copy in quiet moments only";
await save(`copy-${region}`, { region, verdict, labelP95Ms: label, freezeP95Ms: freeze, rows });
console.log({ region, verdict, labelP95Ms: label, freezeP95Ms: freeze });
