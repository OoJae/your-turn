// Plays the visitor from a helper computer in the US. us.ts sends it there. It never gets our key, only passes for single live views.
// Each file in /tmp/jobs holds one address; the answer appears under the same name in /tmp/done.
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { connect, ESCAPE } from "./vnc";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// Where to click, where the answer must show, and where the second click goes. By default GIMP's Colors menu, opened twice.
const nums = (at: number, or: string) => (process.argv[at] ?? or).split(",").map(Number);
const [x, y] = nums(2, "335,66"), AREA = nums(3, "325,96,535,396"), [x2, y2] = nums(4, "335,66"), menu = !process.argv[4];
const ENOUGH = ((AREA[2] - AREA[0]) * (AREA[3] - AREA[1])) / 3; // a third of that area must really look different
for (const d of ["/tmp/jobs", "/tmp/done"]) mkdirSync(d, { recursive: true });

async function visit(address: string) {
  const row: Record<string, unknown> = { asked: Date.now(), tries: 0 };
  try {
    let view: Awaited<ReturnType<typeof connect>> | undefined;
    while (!view) try { (row.tries as number)++; view = await connect(address); } catch (e) {
      if (Date.now() - (row.asked as number) > 40_000) throw e;
      row.lastRefusal = (e as Error).message;
      await sleep(100);
    }
    row.connected = Date.now();
    await view.picture();
    row.seen = Date.now();
    // Like a hand: arrive, press, let go 80 ms later. The clock starts at the press.
    const arrive = async (x: number, y: number) => { view.pointer(0, x, y); await sleep(200); };
    const click = (x: number, y: number) => () => { view.pointer(1, x, y); setTimeout(() => view.pointer(0, x, y), 80); };
    try {
      const calm = view.copy();
      await arrive(x, y);
      row.firstAnswer = await view.answer(click(x, y), ENOUGH, 5000, AREA);
      // One Escape can get lost while the menu's help bubble is appearing, so press until the menu is really gone.
      if (menu) for (row.escapes = 0; (row.escapes as number) < 5; ) {
        await sleep(500);
        view.key(ESCAPE);
        (row.escapes as number)++;
        await sleep(300);
        view.pointer(0, 1200, 250); // rest on the empty desktop
        await sleep(300);
        await view.picture();
        if ((row.leftOver = view.differs(calm, AREA)) < 2000) break;
      }
      else await sleep(1500);
      await arrive(x2, y2);
      row.secondAnswer = await view.answer(click(x2, y2), ENOUGH, 5000, AREA);
    } catch (e) {
      row.answerError = (e as Error).message;
      const old = view.copy();
      await view.picture(); // ask for everything: did the screen change without telling us?
      row.hiddenChange = view.differs(old, AREA);
    }
    view.close();
  } catch (e) { row.error = (e as Error).message; }
  return row;
}

const begun = new Set<string>();
while (true) {
  for (const f of readdirSync("/tmp/jobs")) if (!begun.has(f) && !f.endsWith(".part")) {
    begun.add(f);
    void visit(readFileSync(`/tmp/jobs/${f}`, "utf8").trim()).then((row) => { writeFileSync(`/tmp/done/${f}.part`, JSON.stringify(row)); renameSync(`/tmp/done/${f}.part`, `/tmp/done/${f}`); });
  }
  await sleep(15);
}
