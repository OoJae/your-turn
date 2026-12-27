// Puts the lessons online, and later brings it up to date: bun run online
// The first time, your browser opens so that you can sign in to Cloudflare, and it asks which account gets the page. Nothing it uses can cost money.
//   bun dev/online.ts try   shows the finished page only on this Mac, the way Cloudflare will, with the test copy of our Convex
//   bun dev/online.ts off   takes the page offline again
// The keys for Daytona, Firecrawl and Sentry go straight from .env.local to the live copy of our Convex. They are never shown.
import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";

const NAME = "its-your-turn", ROOT = `${import.meta.dir}/..`, what = process.argv[2] ?? "";
const KEYS = ["DAYTONA_API_KEY", "FIRECRAWL_API_KEY", "SENTRY_DSN"], keys = KEYS.map((name) => process.env[name]), test = process.env.VITE_CONVEX_URL; // from .env.local
/** Each lesson: what its notes in spike/results are called, its film, its page, and its title. */
const LESSONS = [{ kind: "", film: "old-photo", html: "index", title: "Bring back an old photo" }, { kind: "-list", film: "guest-list", html: "list", title: "Sort a list without wrecking it" }, { kind: "-poster", film: "sail-poster", html: "poster", title: "Put a word behind a sail" }];
const say = (words: string) => console.log(`\n${words}`), stop = (words: string): never => { console.error(`\nStopped: ${words}`); process.exit(1); };

/** Runs a program. With `read` it hands back what the program prints, without showing it. */
async function run(command: string[], { input, read, cwd = ROOT, env = process.env }: { input?: string; read?: boolean; cwd?: string; env?: Record<string, string | undefined> } = {}) {
  const p = Bun.spawn(command, { cwd, env, stdin: input === undefined ? "inherit" : new Blob([input]), stdout: read ? "pipe" : "inherit", stderr: read ? "pipe" : "inherit" });
  const [out, trouble] = read ? await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]) : ["", ""];
  return { ok: !(await p.exited), out, trouble };
}
const convex = (...args: string[]) => run(["bunx", "convex", ...args]);
/** Cloudflare's tool. It gets an empty folder and none of our settings, so that it never sees the Daytona key, and a sign-in of its own: this Mac's usual one belongs to other work. */
const empty = await mkdtemp(`${tmpdir()}/online-`), { PATH, HOME, TERM, LANG } = process.env;
let account: { id: string; name: string } | undefined; // the Cloudflare account that holds the page
const cloudflare = (args: string[], read = false) => run([`${ROOT}/node_modules/.bin/wrangler`, ...args], {
  read, cwd: empty, env: { PATH, HOME, TERM, LANG, CLOUDFLARE_AUTH_PROFILE: NAME, CLOUDFLARE_ACCOUNT_ID: account?.id, WRANGLER_SEND_METRICS: "false", DO_NOT_TRACK: "1", WRANGLER_SEND_ERROR_REPORTS: "false", WRANGLER_HIDE_BANNER: "true", WRANGLER_NO_SKILLS_UPDATE_PROMPTS: "true" },
});
const mine = ["--profile", NAME];
/** Who is signed in to Cloudflare under our own name, if anybody is. */
async function who() {
  const it = await cloudflare(["whoami", "--json"], true); // this one takes no --profile, only the setting
  return it.ok ? JSON.parse(it.out.slice(it.out.indexOf("{"))) as { email?: string; accounts: { id: string; name: string }[] } : undefined;
}
/** Finds the account that holds our page, and says the page's address. Nothing, if no account has it yet. */
async function find(accounts: { id: string; name: string }[]) {
  let answered = false, trouble = "";
  for (account of accounts) {
    const list = await cloudflare(["pages", "project", "list", "--json", ...mine], true);
    if (!list.ok) { trouble = list.trouble; continue; }
    answered = true;
    const ours = (JSON.parse(list.out.slice(list.out.indexOf("["))) as Record<string, string>[]).find((p) => p["Project Name"] === NAME);
    if (ours) return `https://${ours["Project Domains"].split(", ")[0]}`;
  }
  return answered ? undefined : stop(`Cloudflare didn't say which pages you have.\n${trouble.trim().slice(-600)}`);
}
/** Asks which account gets the page, before anything is made there: the browser may be signed in to another one. */
async function choose({ email, accounts }: { email?: string; accounts: { id: string; name: string }[] }) {
  if (email) console.log(`You are signed in to Cloudflare as ${email}.`);
  const several = accounts.length > 1;
  if (several) console.log(accounts.map((a, i) => `  ${i + 1}  ${a.name}`).join("\n"));
  const answer = prompt(several ? "Which account gets the page? Type its number, or n for none of these:" : `The page will belong to the account "${accounts[0].name}". Press Enter if that is right, or type n:`, several ? "n" : "y")?.trim().toLowerCase();
  if (answer === undefined) stop("this needs a terminal, because it has a question.");
  account = several ? accounts[Number(answer) - 1] : /^y/.test(answer ?? "") ? accounts[0] : undefined;
  if (account) return;
  await cloudflare(["auth", "delete", NAME]);
  stop("nothing was made at Cloudflare. To use another account, sign out at dash.cloudflare.com in your browser, then run this again.");
}
/** Makes sure that the finished page talks to the right copy of our Convex, and to no other. Says its address. */
async function look(folder: string, page: string) {
  const scripts = (await readdir(`${folder}/assets`)).filter((f) => f.endsWith(".js")), code = (await Promise.all(scripts.map((f) => Bun.file(`${folder}/assets/${f}`).text()))).join("\n");
  const [at, ...others] = [...new Set(code.match(/https:\/\/[a-z0-9-]+\.convex\.cloud/g))], [html, list, poster] = await Promise.all(LESSONS.map((l) => Bun.file(`${folder}/${l.html}.html`).text()));
  if (!at || others.length) stop("the page doesn't know which Convex to ask.");
  for (const [i, key] of keys.entries()) if (key && (code + html + list + poster).includes(key)) stop(`${KEYS[i]} is in the page.`);
  if (code.includes("isConfigSupported")) stop("noVNC's video test is back in the page (see vite.config.ts).");
  if (!html.includes(`${page}/card.jpg`) || !list.includes(`${page}/card-list.jpg`) || !poster.includes(`${page}/card-poster.jpg`)) stop("the page doesn't know its own address.");
  return at;
}

if (what === "off") {
  const page = await find((await who() ?? stop("nobody is signed in to Cloudflare for this page.")).accounts) ?? stop("there is no page online.");
  if (!(await cloudflare(["pages", "project", "delete", NAME, "--yes", ...mine])).ok) stop("Cloudflare didn't take it offline.");
  say(`${page} is offline. The live copy of our Convex is still there, and costs nothing while nobody asks it for a computer.`);
} else if (what === "try") {
  const folder = `${empty}/dist`, page = "http://localhost:5183";
  if (!(await run(["bunx", "vite", "build", "--outDir", folder], { env: { ...process.env, VITE_PAGE: page } })).ok) stop("the page can't be built.");
  if ((await look(folder, page)) !== test) stop("this is not the test copy.");
  const headers = `${folder}/_headers`; await Bun.write(headers, (await Bun.file(headers).text()).replace(" wss:;", " wss: ws://127.0.0.1:*;")); // where pretend computers live
  await cloudflare(["pages", "dev", folder, "--port", "5183", "--ip", "localhost", "--compatibility-date", "2026-12-17", "--show-interactive-dev-session=false"]);
} else {
  const missing = KEYS.filter((_, i) => !keys[i]); if (missing.length || !test) stop(`.env.local has no ${missing.join(" and no ") || "test copy of our Convex"}. Run this from the project's folder, and see .env.local.example.`);
  type Saved = { slug: string; snapshot: string; snapshotId: string; image: string; since?: string };
  const lessons = await Promise.all(LESSONS.map(async ({ kind, film, title, html }) => {
    const { slug, snapshot, snapshotId, image }: Saved = await Bun.file(`${ROOT}/spike/results/turn${kind}-us.json`).json(), notes = `${ROOT}/spike/results/live${kind}-us.json`;
    if (slug !== (await Bun.file(`${ROOT}/public/film/${film}.json`).json()).lesson) stop(`the film "${film}" and its saved computer don't belong together. Film the lesson again: bun dev/film${kind}.ts us`);
    const were = ((await Bun.file(notes).json().catch(() => [])) as Saved[]).filter((l) => l.slug !== slug || l.since), live: Saved = { slug, snapshot, snapshotId, image }, known = were.at(-1)?.slug === slug;
    return { ...live, title, html, note: async (seen = false) => { if (!known) await Bun.write(notes, JSON.stringify([...were, seen ? { ...live, since: new Date().toISOString() } : live], null, 2)); } }; // clean.ts leaves alone what is written here, so it is written before anything can go wrong
  }));
  const teacher = Bun.file(`${ROOT}/src/voice/teacher.json`); if ((await teacher.exists()) && (await teacher.json()).by !== "AssemblyAI") stop("the teacher speaks with this Mac's own voice, and that one may not be published. Record the real one: bun dev/voice.ts");

  say("1 of 5: the live copy of our Convex gets its keys.");
  const set = await run(["bunx", "convex", "env", "list", "--names-only", "--prod"], { read: true });
  if (!set.ok) stop(`Convex didn't answer.\n${set.trouble.trim().slice(-600)}`);
  if (set.out.includes("PRETEND_SCREEN")) stop("the live copy would hand out pretend computers. Remove PRETEND_SCREEN from it first.");
  const take = (name: string) => run(["bunx", "convex", "env", "set", name, "--prod"], { input: process.env[name] }).then(({ ok }) => { if (!ok) stop(`Convex didn't take ${name}.`); }); // every time, because you may have made a new one
  await take(KEYS[0]); // the other two are new, and the code that is live now may not know them yet

  say("2 of 5: Cloudflare. If your browser opens, sign in to your own account there and press Allow.");
  let me = await who();
  if (!me) {
    if (!(await cloudflare(["auth", "create", NAME, "--scopes", "account:read", "user:read", "pages:write"])).ok) stop("the sign-in didn't work.");
    me = await who() ?? stop("the sign-in didn't work.");
  }
  if (!me.accounts.length) stop("Cloudflare says that there is no account behind this sign-in.");
  let page = await find(me.accounts);
  if (!page) {
    await choose(me);
    if (!(await cloudflare(["pages", "project", "create", NAME, "--production-branch", "main", "--force", ...mine])).ok) stop("Cloudflare didn't make a place for the page.");
    page = await find([account!]) ?? stop("Cloudflare didn't say where the page will be.");
  }
  console.log(`The page's address: ${page}`);

  say("3 of 5: build the page, and send the code to the live copy.");
  if (!(await run(["bunx", "convex", "deploy", "--yes", "--cmd", "bunx vite build", "--cmd-url-env-var-name", "VITE_CONVEX_URL"], { env: { ...process.env, VITE_PAGE: page } })).ok) stop("that didn't work. The page online is as it was.");
  if ((await look(`${ROOT}/dist`, page)) === test) stop("the page would ask the test copy.");

  say("4 of 5: tell the live copy which saved computer belongs to each film, and check that its key works."); // the page that is online now goes on with its own
  for (const { slug, title, snapshot, note } of lessons) {
    await note();
    if (!(await convex("run", "--prod", "visits:publish", JSON.stringify({ slug, title, snapshot }))).ok) stop(`Convex didn't take the lesson "${title}".`);
  }
  if (!(await convex("run", "--prod", "daytona:sweep", "{}")).ok) stop("Daytona doesn't accept the key.");
  for (const name of KEYS.slice(1)) await take(name);
  if (!(await convex("run", "--prod", "firecrawl:read", "{}")).ok) console.warn("Firecrawl didn't read the manuals. The page goes on without the new lines, and tries again on Monday."); // only what is missing, if it has read them in the last three days

  say("5 of 5: send the page to Cloudflare.");
  if (!(await cloudflare(["pages", "deploy", `${ROOT}/dist`, "--project-name", NAME, "--branch", "main", "--commit-dirty=true", ...mine])).ok) stop("the page didn't arrive.");
  say("It has arrived. This waits until the address shows it. That can take a few minutes the first time.");
  const pages = await Promise.all(LESSONS.map(async ({ html }) => ({ at: html === "index" ? page : `${page}/${html}`, script: (await Bun.file(`${ROOT}/dist/${html}.html`).text()).match(/\/assets\/(index|main|list|poster)-[\w-]+\.js/)![0] })));
  for (let i = 0; ; i++, await Bun.sleep(3000)) {
    const seen = await Promise.all(pages.map(({ at, script }) => fetch(at, { headers: { "User-Agent": "Mozilla/5.0" } }).then(async (r) => r.ok && r.headers.has("content-security-policy") && (await r.text()).includes(script), () => false)));
    if (seen.every(Boolean)) break;
    if (i > 80) stop(`everything was sent, but ${page} doesn't show it yet. Try the address again in a few minutes.`);
  }
  for (const { note } of lessons) await note(true); // seen online
  say(`Online: ${page}\nTell Claude it's done.`);
}
process.exit();
