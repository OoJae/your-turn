// The look of the pages that only have words: about.html and 404.html.
import "@fontsource/caprasimo/400.css";
import "@fontsource-variable/jost";
import "./style.css";

// In the steps for one's own program: what its manual says about each (convex/firecrawl.ts). Without an answer the steps stand there alone.
type Line = { step: string; says: string; url: string };
const url = import.meta.env.VITE_CONVEX_URL as string | undefined, steps = document.querySelectorAll<HTMLElement>("[data-line]");
if (url && steps.length) void fetch(`${url}/api/query`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: "firecrawl:manual", args: {}, format: "json" }) }).then((r) => r.json()).then(({ value }: { value: { lines: Line[] } | null }) => {
  for (const at of steps) {
    const it = value?.lines.find((l) => l.step === at.dataset.line); if (!it) continue;
    const small = document.createElement("small"), link = Object.assign(document.createElement("a"), { href: it.url, textContent: it.url.includes("gimp.org") ? "GIMP’s manual" : "LibreOffice’s help" });
    small.append(link, `: “${it.says}”`); at.append(small); document.getElementById("manual")!.hidden = false;
  }
}).catch(() => {});
