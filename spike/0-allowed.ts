// Test 0: will Daytona let an account with no payment card do what the idea needs? A few minutes and a few cents of credit.
// It uses Daytona's plain desktop, so nothing has to be built first. Usage: bun spike/0-allowed.ts us
import { api, ARCH, copy, desktopReady, explain, forget, imageHome, leaveRunning, limit, newDesk, now, passing, region, remove, restore, save, screenshot, stillRunning, waitFor, type Machine } from "./daytona";
import { openView } from "./view";

const START = "start a desktop", SAVE = "save it while it runs", BACK = "bring the saved one back, still running", COPY = "copy a running one", LIVE = "show it live", OURS = "open a desktop on our own image";
const stamp = Date.now(), name = `your-turn-s0-allowed-${stamp}`, image = `your-turn-desk-allowed-${stamp}`;
const mine: Machine[] = [], got: Record<string, "yes" | "no" | "busy" | "not tried"> = {}, reasons: Record<string, string> = {}, places: string[] = [];
let saved: string | undefined;

// What the key says about itself. Only advice: the real calls below decide.
const NEEDS = ["sandboxes", "snapshots", "images"].flatMap((x) => [`write:${x}`, `delete:${x}`]);
const key = await api("GET", "/api-keys/current").catch(() => undefined);
const missing = NEEDS.filter((p) => !(key?.project_permissions ?? NEEDS).includes(p));
const atOnce: number | null | undefined = key && (await api("GET", `/orgs/${key.context.org_id}/limits`).then((l) => l.sandboxes.concurrent.limit, () => undefined));

async function can(what: string, ready: boolean, act: () => Promise<unknown>) {
  got[what] = "not tried";
  if (ready) {
    const t = now();
    try { await act(); got[what] = "yes"; } catch (e) { got[what] = passing(e) ? "busy" : "no"; reasons[what] = explain(e); }
    console.log(`${what}: ${got[what]} (${((now() - t) / 1000).toFixed(1)} s)${reasons[what] ? `\n   ${reasons[what]}` : ""}`);
  }
  return got[what] === "yes";
}
async function add(m: Machine) {
  mine.push(m);
  places.push((await api("GET", `/sandboxes/${m.id}`)).region_id);
  return m;
}

// Our own image is built while the rest runs, and judged last.
const order = key && api("POST", "/images", { name: image, region_id: imageHome, cpu_arch: ARCH, dockerfile: "FROM debian:trixie\n" });
const built = order?.then((op: { id: string }) => waitFor(`/images/${op.id}`, "ready", 10 * 60_000));
built?.catch(() => {});

try {
  const desktop = await can(START, true, async () => { await screenshot(await add(await newDesk({ persistent: true }, 900))); await leaveRunning(mine[0]); });
  const kept = await can(SAVE, desktop, async () => {
    saved = (await api("POST", `/sandboxes/${mine[0].id}/snapshots`, { name })).id;
    await waitFor(`/snapshots/${saved}`, "ready", 180_000);
  });
  await can(BACK, kept, async () => { const m = await add(await restore(name)); await desktopReady(m); await stillRunning(m); });
  await can(COPY, desktop, async () => { const m = await add(await copy(mine[0])); await desktopReady(m); await stillRunning(m); });
  await can(LIVE, desktop, async () => (await openView(mine[0])).picture());
  await can(OURS, desktop && !!built, async () => { await built; await screenshot(await add(await newDesk({ image }, 600))); });
} finally {
  await Promise.all(mine.map(remove));
  const op = await order?.catch(() => undefined);
  const left = await Promise.allSettled([saved && forget("snapshots", saved), op && forget("images", op.id)]);
  if (left.some((x) => x.status === "rejected")) console.error("Something saved could not be deleted yet. Run bun spike/clean.ts --old");
}

const must = [START, SAVE, BACK], refused = must.find((w) => got[w] === "no"), busy = must.find((w) => got[w] === "busy");
const verdict = refused ? "NOT YET" : busy ? "TRY AGAIN" : got[COPY] === "no" ? "YES, WITHOUT THE LABELS" : "YES";
await save(`allowed-${region}`, { region, verdict, got, reasons, places, computersAtOnce: atOnce, requestsAMinute: limit.max });
console.log(refused ? `${verdict}. Daytona said no to "${refused}". ${reasons[refused]}${missing.length ? `\nThis key lacks ${missing.join(", ")}, and Daytona can't add permissions later. Please make a new key.` : ""}`
  : busy ? `${verdict} in ten minutes. Daytona was busy or slow at "${busy}", which says nothing about the idea.`
  : `${verdict}. Allowed: ${Object.keys(got).filter((w) => got[w] === "yes").join("; ")}.`);
for (const w of [COPY, LIVE, OURS]) if (!refused && !busy && got[w] !== "yes") console.log(`Not settled: ${w} (${got[w]}).`);
console.log(`Computers allowed at once: ${atOnce === null ? "no limit" : atOnce ?? "not shown"}. Requests allowed a minute: ${limit.max ?? "not shown"}. Machines ran in: ${[...new Set(places)].join(", ") || "none started"}.`);
