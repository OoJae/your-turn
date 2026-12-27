// Deletes every machine these tests started.
//   --old       lists the saved computers and images that nothing needs any more
//   --old --yes deletes them. This can't be undone. What the live page, this Mac's page and the next film start from always stays.
import { api, COPY_NAME, forget, LABELS, remove, sleep } from "./daytona";

const ours = (s: any) => (s.labels?.project === LABELS.project && s.labels?.purpose === LABELS.purpose) || s.name?.startsWith(COPY_NAME);
const problems = new Set<string>(), done = new Set<string>();

// Twice, because Daytona's search may be a moment behind.
for (let round = 0; round < 2; round++) {
  if (round) await sleep(3000);
  const machines = (await list("sandboxes")).filter((s) => ours(s) && !/delet/.test(s.status));
  await Promise.all(machines.map(async (s) => { if (await remove(s)) { done.add(`machine ${s.id}`); problems.delete(s.id); } else problems.add(s.id); }));
}
if (process.argv.includes("--old")) {
  const note = (name: string) => Bun.file(`${import.meta.dir}/results/${name}-us.json`).json().catch(() => undefined), used = new Set<string>(); // the images too, because nobody told us that a saved computer can do without the one it was built from
  for (const lesson of ["", "-list"]) {
    const [live, turn, base] = await Promise.all(["live", "turn", "base"].map((name) => note(name + lesson)));
    if (!(live || lesson) || !turn || !base) throw new Error("spike/results doesn't say what is in use, so nothing is deleted");
    // What was last seen online, and everything after it, because `bun run online` may have stopped halfway. For a day also the one before: some people still have the old page open.
    const all: { since?: string; snapshot: string; image: string }[] = live ?? [], seen = [...all.keys()].filter((i) => all[i].since), last = seen.at(-1) ?? 0, before = seen.at(-2) ?? last, first = Date.now() - Date.parse(all[last]?.since ?? "") < 86_400_000 ? before : last;
    for (const { snapshot, image } of [...all.slice(first), turn, base]) used.add(snapshot).add(image);
  }
  for (const kind of ["snapshots", "images"] as const) for (const x of await list(kind)) {
    if (!/^your-turn-(s0|desk)-/.test(x.name ?? "")) continue;
    if (used.has(x.name) || !process.argv.includes("--yes")) { console.log(used.has(x.name) ? "in use:" : "not needed any more:", kind, x.name); continue; }
    await forget(kind, x.id).then(() => done.add(`${kind} ${x.name}`), (e) => { problems.add(x.id); console.error(`could not delete ${x.name}: ${e.message}`); });
  }
}
for (const x of done) console.log("deleted", x);
console.log(problems.size ? `${problems.size} could not be deleted. Wait a minute and run this again.` : `All clean. ${done.size} deleted.`);
process.exitCode = problems.size ? 1 : 0;

/** Everything of one kind. Daytona is retiring the plain lists in favour of search, but search may be switched off, so know both. */
async function list(kind: "sandboxes" | "snapshots" | "images") {
  return pages(`/${kind}/search`, kind).catch(() => pages(`/${kind}`, kind));
}
async function pages(path: string, kind: string) {
  const all: any[] = [];
  let cursor: string | undefined;
  do {
    const p = await api("GET", `${path}?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
    all.push(...p[kind]);
    cursor = p.next_cursor ?? undefined;
  } while (cursor);
  return all;
}
