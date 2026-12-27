// What Firecrawl picks from a page of a manual for a question, before a lesson asks it for good (`manual` in its list). 5 of the 1,000 free credits a month for each question.
// Usage: bun dev/manual.ts <page> "question" ["question" …]
import { sentence } from "../convex/firecrawl";
const [url, ...finds] = process.argv.slice(2);
await Promise.all(finds.map(async (query) => {
  const r = await fetch("https://api.firecrawl.dev/v2/scrape", { method: "POST", headers: { Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ url, formats: ["markdown", { type: "highlights", query, maxCharacters: 600 }], timeout: 45_000 }) }), { data } = await r.json() as any;
  console.log(`\n${query}\n→ ${sentence(data?.highlights ?? "", data?.markdown ?? "")}\n   ${JSON.stringify(data?.highlights)?.slice(0, 700)}\n   credits ${data?.metadata?.creditsUsed}`);
}));
