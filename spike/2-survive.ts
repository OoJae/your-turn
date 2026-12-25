// Test 2, which decides the project: does an open GIMP survive a restore, ten times out of ten? Usage: bun spike/2-survive.ts us
import { api, blockInternet, desktopReady, internetBlocked, now, passing, region, remove, restore, save, screenshot, tool, windows } from "./daytona";
import { difference } from "./picture";
import { openView } from "./view";

const base = await Bun.file(`${import.meta.dir}/results/base-${region}.json`).json();
const picture = Buffer.from(await Bun.file(`${import.meta.dir}/results/base-${region}.png`).arrayBuffer());

async function one(i: number) {
  const row: Record<string, unknown> = { i };
  let m;
  try {
    const t = now();
    m = await restore(base.snapshot);
    row.runningMs = Math.round(now() - t);
    await desktopReady(m, 20_000);
    const shot = await screenshot(m);
    row.pictureMs = Math.round(now() - t);
    row.difference = difference(picture, shot);
    if ((row.difference as number) > 0.01) await Bun.write(`${import.meta.dir}/results/survive-${region}-${i}.png`, shot);
    row.sameWindows = JSON.stringify(await windows(m)) === JSON.stringify(base.titles);
    row.blockedAtOnce = await internetBlocked(m);
    if (!row.blockedAtOnce) row.blockMs = await blockInternet(m);
    row.blocked = row.blockedAtOnce || (await internetBlocked(m));
    (await openView(m)).close();
    row.viewer = true;
    // Is GIMP alive, or only a frozen picture? Open its first menu and look for a change.
    await tool(m, "POST", "/computeruse/keyboard/key", { key: "F10" });
    await Bun.sleep(800);
    row.menuOpens = difference(shot, await screenshot(m)) > 0.002;
    row.place = (await api("GET", `/sandboxes/${m.id}`)).region_id;
  } catch (e) {
    row.error = (e as Error).message;
    row.busy = passing(e);
  } finally {
    if (m) await remove(m);
  }
  row.pass = !row.error && row.sameWindows && (row.difference as number) <= 0.01 && row.blocked && row.viewer && row.menuOpens;
  console.log(row);
  return row;
}

const rows = [...(await Promise.all([1, 2, 3, 4, 5].map(one))), ...(await Promise.all([6, 7, 8, 9, 10].map(one)))];
const passed = rows.filter((r) => r.pass).length, busy = rows.filter((r) => r.busy).length;
const verdict = passed === rows.length ? "PASS: 10 of 10" : passed + busy === rows.length ? `TRY AGAIN: ${passed} of ${rows.length} passed and Daytona was busy or slow for the rest, which says nothing about the idea`
  : `NOT PASSED: ${passed} of ${rows.length}. Read the rows before deciding anything.`;
await save(`survive-${region}`, { region, verdict, passed, busy, of: rows.length, rows });
console.log(verdict);
