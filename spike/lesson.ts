// The hand that plays the photo lesson inside the cloud computer. The lesson itself is in lessons/old-photo.ts.
import { run, type Machine } from "./daytona";
import type { Step } from "../lessons/old-photo";

export { JACKET, OK, SAIL, STAGES, type Step } from "../lessons/old-photo";

const HAND = Buffer.from(await Bun.file(`${import.meta.dir}/hand.py`).text()).toString("base64");
export async function act(m: Machine, ...steps: Step[]) {
  const r = await run(m, `[ -f /tmp/hand.py ] || echo ${HAND} | base64 -d > /tmp/hand.py; python3 /tmp/hand.py '${JSON.stringify(steps)}'`, 55_000);
  if (r.code) throw new Error(`the hand slipped: ${r.out.slice(-300)}`);
}
