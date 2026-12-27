// What the tests with pretend visitors need first. Stops unless the test copy of our Convex hands out pretend computers, so no test can spend credit by mistake. REAL=1 wants real ones.
/** Convex's own tool, on the test copy. It can hang on a bad line. */
export function convex(...args: string[]) {
  for (let i = 0; i < 3; i++) { const r = Bun.spawnSync(["bunx", "convex", ...args], { stderr: "ignore", timeout: 20_000 }); if (r.success) return r.stdout.toString().trim(); }
  return "";
}
const alone = !!process.env.ALONE; // no Convex at all, see hidden.ts
const local = alone && await fetch(`http://127.0.0.1:${process.env.DESK ?? 5184}/api/kind`).then((r) => r.text(), () => ""); // dev/server.ts says what it hands out
if (alone && !local) { console.error("Nobody hands out computers here. Start dev/server.ts first."); process.exit(1); }
const online = !alone && (process.env.PAGE ?? "").startsWith("https:"); // the page that everybody sees: ask the live copy of our Convex, not the test copy
const pretend = local ? local === "pretend" : online ? convex("env", "list", "--names-only", "--prod").includes("PRETEND_SCREEN") : convex("env", "get", "PRETEND_SCREEN").startsWith("ws://127.0.0.1");
if (!pretend && !process.env.REAL) { console.error(alone ? "dev/server.ts hands out real computers. Start it with PRETEND=1." : "This Convex hands out real computers. Set PRETEND_SCREEN first."); process.exit(1); }
if (pretend && process.env.REAL) { console.error(alone ? "dev/server.ts hands out pretend computers. Start it without PRETEND." : "This Convex hands out pretend computers. Remove PRETEND_SCREEN first."); process.exit(1); }
if (!alone && !online) convex("run", "--component", "rateLimiter", "lib:clearAll", "{}"); // all our visitors come from one network, and it may only ask so often
