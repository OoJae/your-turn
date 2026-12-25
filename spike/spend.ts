// Our own stop, so these tests can never eat the free credit.
// A machine is counted at the top price for its whole time limit before it starts, and the unused part is given back
// once it is deleted. A crash therefore counts too much, never too little. Image builds and storage are not counted.
// The count is kept in results/spend.json and carries over from run to run. SPEND_CAP=8 raises the limit for one run.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

// The computer we can afford. Daytona bills the larger of reserved and used, so reserve little and allow bursts.
// SIZE=1,2,4096,4096 tries a bigger one (cores reserved, cores at most, MiB reserved, MiB at most).
export const SIZE = (process.env.SIZE ?? "0.25,1,1024,3072").split(",").map(Number);
const DIR = `${import.meta.dir}/results`, FILE = `${DIR}/spend.json`;
const CAP = Number(process.env.SPEND_CAP ?? 5);
// Dollars a second with every core and all the memory busy, on demand, 23 December 2026, in the dearest places (2x; region us is 1.15x).
// Beware: Daytona's pricing page shows the cheaper "preemptible" prices first. Those computers can be taken away mid-use.
const TOP_PRICE = ((SIZE[1] * 0.101 + (SIZE[3] / 1024) * 0.0162) * 2) / 3600;
let spent: number = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")).dollarsAtMost : 0;
const held = new Map<string, { from: number; seconds: number }>();
/** Once true, a test's numbers say nothing about the idea, only about our limit. */
export let stoppedByUs = false;

function count(dollars: number) {
  spent += dollars;
  mkdirSync(DIR, { recursive: true });
  writeFileSync(FILE, JSON.stringify({ dollarsAtMost: Number(spent.toFixed(4)), cap: CAP }));
}

/** Starts one machine, or refuses if its whole time limit would pass the cap. */
export async function spend<T extends { id: string }>(seconds: number, start: () => Promise<T>): Promise<T> {
  const cost = seconds * TOP_PRICE;
  if (spent + cost > CAP) {
    stoppedByUs = true;
    throw new Error(`stopped by our own limit: these tests may use at most $${CAP} of computer time`);
  }
  count(cost);
  try {
    const op = await start();
    held.set(op.id, { from: performance.now(), seconds });
    return op;
  } catch (e) {
    const status = (e as { status?: number }).status;
    if (status && status < 500) count(-cost); // clearly refused, so nothing is running
    throw e;
  }
}

export function giveBack(id: string) {
  const h = held.get(id);
  if (h) count(-Math.max(0, h.seconds - (performance.now() - h.from) / 1000) * TOP_PRICE);
  held.delete(id);
}

export const limitOf = (id: string) => held.get(id)?.seconds;
export const spentLine = () => `computer time used by these tests so far: at most $${spent.toFixed(2)} of our own $${CAP} limit`;
