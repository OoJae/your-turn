// The official manuals of GIMP, LibreOffice and Audacity have a line about each step of the lessons. Firecrawl looks them up every two weeks, and the page shows it, with a link, to whoever pauses the film or is stuck.
// No visitor waits for Firecrawl, and it hears of none. One reading costs 170 of the 1,000 free credits a month. In the week between, it only looks for lines that are missing.
import { v } from "convex/values";
import { MANUAL as LIST } from "../lessons/guest-list";
import { MANUAL as PHOTO } from "../lessons/old-photo";
import { MANUAL as POSTER } from "../lessons/poster";
import type { Manual } from "../lessons/kit";
import { MANUALS } from "../lessons/shelf";
import { api, internal } from "./_generated/api";
import { env, internalAction, internalMutation, query } from "./_generated/server";

const MANUAL: Record<string, Manual> = { ...PHOTO, ...LIST, ...POSTER, ...MANUALS }; // no step has the same name in two of them
const FRESH = 13 * 86_400_000; // ms. In a younger reading only what is missing is looked up.

/** Text as a reader sees it, without Markdown's signs. Each cell of a table stands alone. */
const plain = (text: string) => text.replaceAll("&quot;", '"').replaceAll("&amp;", "&").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\|/g, "\n\n").replace(/[*`\\]+|^#+ |\b_|_\b/gm, "").replace(/[^\S\n]+/g, " ");
const flat = (text: string) => plain(text).replace(/\s+/g, " ");
/** The first whole sentence of what was picked that is short enough to show, and really stands on the page. An AI picks, so nobody takes its word for it. */
export function sentence(picked: string, page: string, most = 150) {
  const all = flat(page), some = plain(picked).split(/\n\s*\n|(?<=[.!?])\s+(?=[A-Z“"])/).map((s) => s.replace(/\s+/g, " ").trim());
  return some.find((s) => s.length >= 30 && s.length <= most && /^[A-Z“"].*[.!?]$/.test(s) && all.includes(s));
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function scrape(url: string, query: string): Promise<{ markdown?: string; highlights?: string | null }> {
  const body = JSON.stringify({ url, formats: ["markdown", { type: "highlights", query, maxCharacters: 600 }], timeout: 45_000 });
  for (let tries = 1; ; tries++) {
    const res = await fetch("https://api.firecrawl.dev/v2/scrape", { method: "POST", headers: { Authorization: `Bearer ${env.FIRECRAWL_API_KEY}`, "Content-Type": "application/json" }, body });
    if (res.ok) return (await res.json()).data ?? {};
    if (tries > 2 || ![408, 429, 500, 502, 503, 504].includes(res.status)) throw new Error(`Firecrawl said ${res.status}`);
    await wait(1000 * (Number(res.headers.get("Retry-After")) || 5 * tries));
  }
}
export const read = internalAction({ args: {}, handler: async (ctx): Promise<null> => {
  const old = await ctx.runQuery(api.firecrawl.manual, {});
  if (!env.FIRECRAWL_API_KEY) return null;
  const lines: { step: string; says: string; url: string }[] = [];
  for (const [step, { url, find, most }] of Object.entries(MANUAL)) if (!old || Date.now() - old.readAt >= FRESH || !old.lines.some((l) => l.step === step)) try {
    const { markdown, highlights } = await scrape(url, find), says = sentence(highlights ?? "", markdown ?? "", most);
    if (says) lines.push({ step, says, url }); else console.warn(`no line of the manual for "${step}"`);
  } catch (e) { console.warn(`${step}: ${(e as Error).message}`); }
  if (lines.length) await ctx.runMutation(internal.firecrawl.keep, { lines });
  return null;
} });
/** A step for which nothing was found this time keeps its line from before. */
export const keep = internalMutation({ args: { lines: v.array(v.object({ step: v.string(), says: v.string(), url: v.string() })) }, handler: async (ctx, { lines }) => {
  const old = await ctx.db.query("manual").first(), kept = (old?.lines ?? []).filter((l) => l.step in MANUAL && !lines.some((n) => n.step === l.step)), now = { lines: [...lines, ...kept], readAt: Date.now() };
  if (old) await ctx.db.replace("manual", old._id, now); else await ctx.db.insert("manual", now);
} });
export const manual = query({ args: {}, handler: async (ctx) => { const m = await ctx.db.query("manual").first(); return m && { lines: m.lines, readAt: m.readAt }; } });
