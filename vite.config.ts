import { existsSync, readdirSync, readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { words } from "./lessons/kit";
import { KITS } from "./lessons/shelf";

/** Before anything else on the page may run, noVNC tries out a video decoder. On some new Android phones that never ends, and the page stays blank:
 *  https://github.com/novnc/noVNC/issues/2034. Our computers send pictures, no video, so the page does without the test.
 *  And it takes a finger's pull for a tap until it is 50 dots long. On a small phone, where the picture is small too, that is more than some things of a lesson have to move. */
const ourNoVNC: Plugin = {
  name: "our-novnc",
  transform(code, id) {
    const change = [["core/util/browser.js", "= await _checkWebCodecsH264DecodeSupport()", "= false"], ["core/input/gesturehandler.js", "const GH_MOVE_THRESHOLD = 50;", "const GH_MOVE_THRESHOLD = 20;"]].find(([file]) => id.includes(`novnc/${file}`)); if (!change) return;
    const out = code.replace(change[1], change[2]); if (out === code) throw new Error(`noVNC has changed. Look at ${change[0]} again.`);
    return { code: out, map: null };
  },
};

/** about.html speaks of the teacher's voice only if there is one (dev/voice.ts). */
const voiced: Plugin = {
  name: "voiced",
  transformIndexHtml(html, { filename }) {
    if (!filename.endsWith("about.html")) return;
    const part = /\n\s*<!-- the voice -->([\s\S]*?)\s*<!-- end of the voice -->\n/; if (!part.test(html)) throw new Error("about.html has lost its part about the voice");
    return html.replace(part, existsSync("src/voice/teacher.json") ? "$1\n" : "");
  },
};

const safe = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/** The lessons that are lists of screens share one page, lesson.html. Each gets a copy with its own name and its own picture for chats, because those are read without running anything. */
const pageOf = (html: string, id: string) => { const k = KITS.find((k) => k.id === id)!; return Object.entries({ ID: id, TITLE: k.card.title, TEXT: k.card.text, ALT: k.card.alt }).reduce((h, [n, w]) => h.replaceAll(`%LESSON_${n}%`, safe(w)), html); };
/** And about.html says how to do each of them at home. */
const atHome = () => KITS.map((k) => `<h2 id="${k.id}">${safe(k.title)}</h2>\n    <p>${safe(k.home.intro)}</p>\n    <ol>${k.home.steps.map((s) => (typeof s === "string" ? `<li>${safe(words(s, false))}</li>` : `<li data-line="${k.id}:${s[1]}">${safe(words(s[0], false))}</li>`)).join("")}</ol>${k.home.others.length ? `\n    <p>${k.home.others.map(([program, how]) => `<b>In ${safe(program)}:</b> ${safe(how)}`).join(" ")}</p>` : ""}`).join("\n\n    ");
const shelf: Plugin = {
  name: "shelf",
  transformIndexHtml(html, { filename }) { return filename.endsWith("about.html") ? html.replace("<!-- the other lessons -->", atHome()) : html; },
  configureServer({ middlewares, transformIndexHtml }) {
    middlewares.use((ask, answer, next) => {
      const id = ask.url?.split("?")[0].slice(1) ?? ""; if (!KITS.some((k) => k.id === id)) return next();
      void transformIndexHtml(ask.url!, pageOf(readFileSync("lesson.html", "utf8"), id)).then((html) => { answer.setHeader("Content-Type", "text/html"); answer.end(html); }, next);
    });
  },
  generateBundle: { order: "post", handler(_, bundle) {
    const page = bundle["lesson.html"]; if (page?.type !== "asset") throw new Error("lesson.html is missing");
    for (const { id } of KITS) this.emitFile({ type: "asset", fileName: `${id}.html`, source: pageOf(String(page.source), id) });
    delete bundle["lesson.html"];
  } },
};

/** licenses.txt: the licence of everything that is in the page, as these licences ask. */
const licences: Plugin = {
  name: "licences", apply: "build",
  generateBundle(_, bundle) {
    const text = (file: string) => readFileSync(file, "utf8").trim(), line = `\n\n${"-".repeat(78)}\n\n`;
    const folders = new Set(Object.values(bundle).flatMap((f) => (f.type === "chunk" ? f.moduleIds : [])).flatMap((id) => id.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0] ?? []));
    const parts = [...folders].sort().flatMap((folder) => {
      const { name, version, license } = JSON.parse(text(`${folder}/package.json`)), file = readdirSync(folder).find((f) => /^licen[cs]e/i.test(f));
      if (!file) throw new Error(`${name} comes without a licence file`);
      const part = `${name} ${version}, ${license}\n\n${text(`${folder}/${file}`)}`;
      return name !== "@novnc/novnc" ? part : [
        `${part}\n\nIts source is at https://github.com/novnc/noVNC/tree/v${version}. This page changes two lines of it: the last one of the video test\nin core/util/browser.js, which now reads: supportsWebCodecsH264Decode = false;\nand in core/input/gesturehandler.js: const GH_MOVE_THRESHOLD = 20;`,
        `pako, as it comes with noVNC\n\n${text(`${folder}/vendor/pako/LICENSE`)}`,
        `DES cipher, as it comes with noVNC (core/crypto/des.js)\n\n${text(`${folder}/core/crypto/des.js`).split("*/")[0].replace(/^\/?\s?\*+ ?/gm, "").trim()}`,
      ];
    });
    if (parts.length < 8) throw new Error("licences are missing"); // React in three parts, Convex, noVNC in three parts, two typefaces
    this.emitFile({ type: "asset", fileName: "licenses.txt", source: `Software and typefaces in this page, with their licences.${line}${parts.join(line)}\n` });
  },
};

export default defineConfig({
  plugins: [react(), ourNoVNC, voiced, shelf, licences],
  optimizeDeps: { exclude: ["@novnc/novnc"] }, // so that `bun run dev` changes these two lines as well
  build: { chunkSizeWarningLimit: 700, target: ["chrome108", "firefox112", "safari15.5"], rolldownOptions: { input: ["index.html", "list.html", "poster.html", "lesson.html", "lessons.html", "friend.html", "about.html", "404.html"] } },
  server: { host: "localhost", port: 5183, strictPort: true, proxy: { "/api": "http://127.0.0.1:5184" } },
});
