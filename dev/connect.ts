// Connects this project to your Convex account. Run it yourself, once: bun run connect
// It signs this Mac in, makes a project called "your-turn", sends the code, hands Convex the Daytona key, and names the saved computer.
// The key goes straight from .env.local to Convex. It is never shown.
const key = process.env.DAYTONA_API_KEY;
async function convex(what: string, args: string[], input?: string) {
  console.log(`\n${what}`);
  const p = Bun.spawn(["bunx", "convex", ...args], { stdin: input === undefined ? "inherit" : new Blob([input]), stdout: "inherit", stderr: "inherit" });
  if (await p.exited) { console.error(`\nThat step didn't work. Nothing else was done. You can run "bun run connect" again.`); process.exit(1); }
}
if (!key) { console.error("There is no Daytona key in .env.local. Run this from the project's folder."); process.exit(1); }
const lessons = await Promise.all([["turn-us", "Bring back an old photo"], ["turn-list-us", "Sort a list without wrecking it"], ["turn-poster-us", "Put a word behind a sail"]].map(async ([notes, title]) => { const { slug, snapshot } = await Bun.file(`${import.meta.dir}/../spike/results/${notes}.json`).json(); return { slug, title, snapshot }; }));

await convex("1 of 4: sign in. Your browser opens; check the code there and confirm.", ["login", "--device-name", "my-mac"]);
await convex("2 of 4: make the project and send the code. If it asks for a region, choose US East.", process.env.CONVEX_DEPLOYMENT ? ["dev", "--once"] : ["dev", "--once", "--configure", "new", "--project", "your-turn", "--dev-deployment", "cloud"]);
await convex("3 of 4: hand Convex the Daytona key.", ["env", "set", "DAYTONA_API_KEY"], key);
for (const lesson of lessons) await convex(`4 of 4: tell Convex which saved computer visitors get for "${lesson.title}".`, ["run", "visits:publish", JSON.stringify(lesson)]);
console.log("\nConnected. Tell Claude it's done.");
export {};
