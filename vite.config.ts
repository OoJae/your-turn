import { existsSync, readdirSync, readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** Before anything else on the page may run, noVNC tries out a video decoder. On some new Android phones that never ends, and the page stays blank:
 *  https://github.com/novnc/noVNC/issues/2034. Our computers send pictures, no video, so the page does without the test. */
const noVideoTest: Plugin = {
  name: "no-video-test",
  transform(code, id) {
    if (!id.includes("novnc/core/util/browser.js")) return;
    const out = code.replace("= await _checkWebCodecsH264DecodeSupport()", "= false");
    if (out === code) throw new Error("noVNC has changed. Look at its video test again.");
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
        `${part}\n\nIts source is at https://github.com/novnc/noVNC/tree/v${version}. This page changes one line of it, the last one of the video test\nin core/util/browser.js, which now reads: supportsWebCodecsH264Decode = false;`,
        `pako, as it comes with noVNC\n\n${text(`${folder}/vendor/pako/LICENSE`)}`,
        `DES cipher, as it comes with noVNC (core/crypto/des.js)\n\n${text(`${folder}/core/crypto/des.js`).split("*/")[0].replace(/^\/?\s?\*+ ?/gm, "").trim()}`,
      ];
    });
    if (parts.length < 8) throw new Error("licences are missing"); // React in three parts, Convex, noVNC in three parts, two typefaces
    this.emitFile({ type: "asset", fileName: "licenses.txt", source: `Software and typefaces in this page, with their licences.${line}${parts.join(line)}\n` });
  },
};

export default defineConfig({
  plugins: [react(), noVideoTest, voiced, licences],
  optimizeDeps: { exclude: ["@novnc/novnc"] }, // so that `bun run dev` leaves the video test out as well
  build: { chunkSizeWarningLimit: 700, target: ["chrome108", "firefox112", "safari15.5"], rolldownOptions: { input: ["index.html", "list.html", "poster.html", "friend.html", "about.html", "404.html"] } },
  server: { host: "localhost", port: 5183, strictPort: true, proxy: { "/api": "http://127.0.0.1:5184" } },
});
