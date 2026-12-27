// The page's own hand on the visitor's computer, for whoever can't use a mouse. It goes a way of the lesson (lessons/kit.ts), as the filming did.
import type { Step } from "../../lessons/kit";
import type { Live } from "../live/live";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function play(l: Live, steps: Step[]) {
  for (const [what, ...rest] of steps as [string, ...(string | number)[]][]) {
    const [x, y, ...to] = rest as number[];
    if (what === "wait") await wait(1000 * x);
    else if (what === "move") l.mouse([x, y], false);
    else if (what === "click") { l.click([x, y]); await wait(80); }
    else if (what === "double") { l.click([x, y]); await wait(90); l.click([x, y]); await wait(80); }
    else if (what === "drag") {
      let [a, b] = [x, y]; l.mouse([a, b], false); await wait(60); l.mouse([a, b], true); await wait(80);
      for (let k = 0; k < to.length; k += 2) { for (let i = 1; i <= 14; i++) { l.mouse([Math.round(a + ((to[k] - a) * i) / 14), Math.round(b + ((to[k + 1] - b) * i) / 14)], true); await wait(28); } [a, b] = [to[k], to[k + 1]]; }
      await wait(80); l.mouse([a, b], false);
    } else if (what === "key") l.keys(String(rest[0]));
  }
}
