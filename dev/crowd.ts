// A crowd of pretend visitors who all arrive in the same second, sent through the real Convex. Usage: bun dev/crowd.ts [visitors] [judges]
// Refuses to run unless this Convex is set to pretend computers, so it can't spend credit. real-crowd.ts is the one that does.
import { api } from "../convex/_generated/api";
import { JACKET, onPhoto, SAIL, type Spot } from "../lessons/old-photo";
import "./pretending";
import { Visitor } from "./visitor";

const url = process.env.VITE_CONVEX_URL!, [visitors, judges] = [Number(process.argv[2] ?? 40), Number(process.argv[3] ?? 5)];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms)), pct = (xs: number[], p: number) => xs.sort((a, b) => a - b)[Math.max(0, Math.ceil(xs.length * p) - 1)];

const at = (spot: Spot) => { const [x, y] = onPhoto(spot)!; return { x, y }; };
const until = async (what: () => boolean, ms: number) => { for (const end = Date.now() + ms; !what() && Date.now() < end;) await sleep(50); return what(); };
const tell = (name: string, ok: boolean, more = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${more ? `: ${more}` : ""}`); if (!ok) process.exitCode = 1; };

const crowd = Array.from({ length: visitors }, () => new Visitor(url)), bench = Array.from({ length: judges }, () => new Visitor(url, true)), all = [...crowd, ...bench];
const trips = await Promise.all(all.map((v) => v.connect()));
console.log(`${all.length} connected. One trip to Convex and back from here: ${Math.round(pct(trips, 0.5))} ms (middle), ${Math.round(pct(trips, 0.95))} ms (slow)`);

await Promise.all(crowd.map((v) => v.ask()));
const places = Math.min(visitors, 35), waiting = visitors - places;
await until(() => crowd.filter((v) => v.state === "ready").length === places && crowd.every((v) => v.states.length), 40_000);
const first = crowd.filter((v) => v.at.ready);
tell(`${places} of ${visitors} get a computer at once`, first.length === places, `${first.length}`);
tell("nobody was refused or got an error", all.every((v) => !v.errors.length && !v.why), [...new Set(all.flatMap((v) => v.errors))].join(" | ").slice(0, 400));
const inLine = () => crowd.filter((v) => v.state === "line").map((v) => v.place).sort((a, b) => a - b);
await until(() => inLine().every((p) => p > 0), 15_000); // the line is renewed every ten seconds
const line = inLine();
tell(`the other ${waiting} wait in line, each in their own place`, line.length === waiting && line.every((p, i) => p === i + 1), line.join(", "));
const numbers = first.map((v) => v.number!);
tell("every computer has its own number", new Set(numbers).size === numbers.length);
const took = (from: string, to: string, vs = first) => { const xs = vs.map((v) => v.at[to] - v.at[from]); return `${Math.round(pct(xs, 0.5))} ms middle, ${Math.round(Math.max(...xs))} ms slowest`; };
console.log(`      asking and being let in: ${took("begin", "asked")}\n      asking until the computer is theirs: ${took("begin", "ready")} (1500 ms of it is the pretend start)`);

if (judges) {
  await Promise.all(bench.map((v) => v.ask()));
  tell(`${judges} judges come to a full house and get the kept places`, await until(() => bench.every((v) => v.state === "ready"), 20_000), took("begin", "ready", bench));
}
await Promise.all([...first, ...bench].map((v, i) => v.still([i % 4 ? { ...at(SAIL), colour: "white" } : { ...at(JACKET), colour: "green" }])));
await Promise.all(first.slice(0, waiting).map((v) => v.leave()));
tell("when that many leave, the whole line gets in", await until(() => crowd.every((v) => v.at.ready), 20_000));
await Promise.all(all.filter((v) => v.state !== "over").map((v) => v.leave()));
tell("everyone is out", await until(() => all.every((v) => v.state === "over"), 10_000));
const look = () => Promise.all([all[0].client.query(api.answers.house, {}), all[0].client.query(api.answers.sea, {})]);
let [house, sea] = await look();
for (let i = 0; i < 26 && house?.inside; i++) { await sleep(1000); [house, sea] = await look(); }
tell("the house is empty again", house?.inside === 0, `${sea?.totals.white} blue-grey, ${sea?.totals.green} green, ${house?.computers} computers so far, ${house?.left.everyone} turns left today`);
console.log(`      per visitor from the page's side: ${(all.reduce((n, v) => n + v.calls + v.updates, 0) / all.length).toFixed(1)} calls and updates`);
await Promise.all(all.map((v) => v.client.close()));
process.exit();
