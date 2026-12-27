// What the tests with pretend visitors need first. Stops unless the test copy of our Convex hands out pretend computers, so no test can spend credit by mistake. REAL=1 wants real ones.
/** Convex's own tool, on the test copy. It can hang on a bad line. */
export function convex(...args: string[]) {
  for (let i = 0; i < 3; i++) { const r = Bun.spawnSync(["bunx", "convex", ...args], { stderr: "ignore", timeout: 20_000 }); if (r.success) return r.stdout.toString().trim(); }
  return "";
}
const alone = !!process.env.ALONE; // no Convex at all, see hidden.ts
if (alone && process.env.REAL) { console.error("ALONE=1 has no real computers."); process.exit(1); }
const pretend = alone || convex("env", "get", "PRETEND_SCREEN").startsWith("ws://127.0.0.1");
if (!pretend && !process.env.REAL) { console.error("This Convex hands out real computers. Set PRETEND_SCREEN first."); process.exit(1); }
if (pretend && process.env.REAL) { console.error("This Convex hands out pretend computers. Remove PRETEND_SCREEN first."); process.exit(1); }
if (!alone) convex("run", "--component", "rateLimiter", "lib:clearAll", "{}"); // all our visitors come from one network, and it may only ask so often
