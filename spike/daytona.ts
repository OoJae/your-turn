// Small Daytona REST client for the step 1 tests. Never prints the key or any token.
import { giveBack, limitOf, SIZE, spend, spentLine, stoppedByUs } from "./spend";

const BASE = process.env.DAYTONA_API_URL ?? "https://api.daytona.com";
const KEY = process.env.DAYTONA_API_KEY;
if (!KEY) {
  console.error("No Daytona key yet. Open .env.local (or copy .env.local.example to it) and paste your key after DAYTONA_API_KEY=");
  process.exit(1);
}

const asked = process.argv[2];
/** Where machines run. Always sent: a restore that leaves it out goes to the saved computer's own place, which may cost more. */
export const region = asked && !asked.startsWith("-") ? asked : "us";
/** Where images are built and kept: one named site, because Daytona refuses the broadest regions and may otherwise pick a site that
 *  can't build for our processor (us-east-wha-1). It copies an image to wherever a machine needs it. Only the build costs more. */
export const imageHome = ({ earth: "us-east-iad-2", us: "us-east-iad-2", eu: "eu-central-fra-1" } as Record<string, string>)[region] ?? region;
const [cpu, cores_max, memory_mib, memory_max_mib] = SIZE;
export const ARCH = "amd64"; // GIMP's own build only runs on this kind of processor, and a region may default to the other
export const DESK = {
  cpu, cores_max, memory_mib, memory_max_mib, cpu_arch: ARCH,
  // Not persistent, unless PERSISTENT=1. Daytona only copies persistent machines (tests 0 and 3 need that), but keeps them on one
  // site, where a crowd of restores waits in line: about one a second.
  persistent: process.env.PERSISTENT === "1",
  desktop: { environment: "xfce", resolution: { width: 1280, height: 720 } },
  network_policy: { block_all: true },
};
export const LABELS = { project: "your-turn", purpose: "step1" };
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const now = () => performance.now();
export type Machine = { id: string; toolbox: string };

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public retryAfter?: string) {
    super(`${status} ${code}: ${message}`);
  }
}

// Answers that mean "busy, ask again". Nothing was done, and they tell us nothing about the idea.
const BUSY = new Set(["SANDBOX_TRANSITION_IN_PROGRESS", "SECRETS_TRANSITION_IN_PROGRESS", "NETWORK_POLICY_TRANSITION_IN_PROGRESS", "SNAPSHOT_NOT_READY", "SNAPSHOT_IN_PROGRESS", "SANDBOX_NOT_RUNNING"]);
const askAgain = (e: ApiError) => (e.status === 429 && e.code !== "LIMIT_EXCEEDED") || (e.status === 503 && e.code !== "ADDON_UNAVAILABLE") || BUSY.has(e.code);
/** True when a failure was Daytona or the network having a bad moment, not a refusal. */
export const passing = (e: unknown) => e instanceof ApiError
  ? askAgain(e) || [500, 502, 504].includes(e.status)
  : /timed? ?out|network|socket|connect|fetch|still .* after|not ready in time/i.test((e as Error)?.message ?? "");

/** What a refusal means for someone with no card, in plain words. */
export function explain(e: unknown) {
  const { status, code, message } = e as ApiError;
  const noCredit = "The account has no credit. Is the email verified, and does the wallet page show the free credit?";
  const meaning = status === 401 ? "The key is wrong, was deleted, or has expired." : ({
    FEATURE_NOT_ENABLED: "Daytona has not switched this feature on for the account.",
    ENTITLEMENT_REQUIRED: "Daytona wants a paid plan for this.",
    PAYMENT_METHOD_REQUIRED: "Daytona wants a payment card for this.",
    ORG_SUSPENDED: noCredit, INSUFFICIENT_BALANCE: noCredit, PAYMENT_REQUIRED: noCredit,
    PROJECT_BUDGET_EXCEEDED: "The monthly budget set for this Daytona project is used up. It can be raised on the project's page.",
    LIMIT_EXCEEDED: "The account already has as many of these as it may have. Run bun spike/clean.ts --old, then try again.",
    FORBIDDEN: "The key is missing a permission: it needs write and delete for sandboxes, snapshots and images. Keys made on daytona.io can't save running computers, so make it at app.daytona.com.",
  } as Record<string, string>)[code];
  return meaning ? `${message}\nIn plain words: ${meaning}` : message;
}

/** Daytona's request limit, as its reply headers report it. `lowest` is the least room we ever had. */
export const limit: { max?: number; left?: number; lowest?: number; at: number } = { at: 0 };
function noteLimit(h: Headers) {
  const left = h.get("x-ratelimit-remaining-authenticated"), max = h.get("x-ratelimit-limit-authenticated");
  if (left === null) return;
  Object.assign(limit, { left: Number(left), max: max === null ? limit.max : Number(max), lowest: Math.min(limit.lowest ?? Infinity, Number(left)), at: now() });
}
/** Waits for a fresh minute if fewer than `n` requests are left, so our own pace never spoils a measurement. */
export async function roomFor(n: number) {
  const wait = limit.at + 61_000 - now();
  if (limit.left !== undefined && limit.left < Math.min(n, limit.max ?? n) && wait > 0) await sleep(wait);
}

const PATIENCE = Number(process.env.PATIENCE ?? 90_000);
/** How often we were told to ask again, by reason. Saved with every result, so waiting can't hide a problem. */
export const waits: Record<string, number> = {};

async function reply<T>(url: string, method: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ data: T; etag: string | null }> {
  // Creates carry one idempotency key for all tries, so asking again after a lost answer can't start a second machine.
  const repeatable = method === "GET" || method === "DELETE" || !!(body as { idempotency_key?: string })?.idempotency_key;
  for (let i = 0, end = now() + PATIENCE; ; i++) {
    try { return await once<T>(url, method, body, headers); } catch (e) {
      const wait = 1000 * Number((e as ApiError).retryAfter) || Math.min(10_000, 250 * 2 ** i);
      if (!passing(e) || !(repeatable || (e instanceof ApiError && askAgain(e))) || now() + wait > end) throw e;
      const why = e instanceof ApiError ? `${e.status} ${e.code}` : (e as Error).message;
      waits[why] = (waits[why] ?? 0) + 1;
      await sleep(wait);
    }
  }
}

async function once<T>(url: string, method: string, body: unknown, headers: Record<string, string>) {
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${KEY}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(75_000),
  });
  noteLimit(res.headers);
  const text = await res.text();
  if (!res.ok) {
    let e: Record<string, string | undefined> = {};
    try { e = JSON.parse(text); } catch {}
    const more = ["feature", "entitlement", "limit", "trace_id"].filter((k) => e[k]).map((k) => ` [${k}: ${e[k]}]`).join("");
    throw new ApiError(res.status, e.code ?? "HTTP_ERROR", (e.message ?? text.slice(0, 200)) + more, res.headers.get("retry-after") ?? undefined);
  }
  return { data: (text ? JSON.parse(text) : undefined) as T, etag: res.headers.get("etag") };
}

export const api = async <T = any>(method: string, path: string, body?: unknown, headers?: Record<string, string>) =>
  (await reply<T>(BASE + path, method, body, headers)).data;

// The docs show {toolboxProxyUrl}/{sandboxId}/...; accept a base URL that already ends in the id too.
export const machine = (op: { id: string; toolbox_proxy_url: string }): Machine => {
  const base = op.toolbox_proxy_url.replace(/\/$/, "");
  return { id: op.id, toolbox: base.endsWith(op.id) ? base : `${base}/${op.id}` };
};
export const tool = async <T = any>(m: Machine, method: string, path: string, body?: unknown) => (await reply<T>(m.toolbox + path, method, body)).data;

/** Turns the internet off on one machine, waits until the rule is in force, and returns how many ms that took. */
export async function blockInternet(m: Machine) {
  const path = `/sandboxes/${m.id}/network-policy`, t = now();
  const { etag } = await reply(BASE + path, "GET");
  if (!etag) throw new Error("could not read the network policy: no version came with it");
  await api("PUT", path, { block_all: true }, { "If-Match": etag });
  while (true) {
    const p = await api("GET", path);
    if (p.status === "applied") return Math.round(now() - t);
    if (p.status === "failed") throw new Error(`Daytona could not block the internet: ${p.error ?? "no reason given"}`);
    if (now() - t > 30_000) throw new Error(`the internet block is still ${p.status ?? "not confirmed"} after 30 s`);
    await sleep(250);
  }
}

/** Waits for a status, and stops at once if it can no longer come. */
export async function waitFor(path: string, wanted: string, limitMs = 60_000) {
  const end = now() + limitMs;
  while (true) {
    const left = Math.max(1000, Math.min(55_000, Math.round(end - now())));
    const x = await api("GET", `${path}?wait=${wanted}&timeout_ms=${left}`);
    if (x.status === wanted) return x;
    if (/fail|error|delet|cancel|lost|stop|paus/i.test(x.status)) throw new Error(`${path} is ${x.status}: ${x.error?.message ?? x.error ?? "no reason given"}`);
    if (now() > end) throw new Error(`${path} is still ${x.status} after ${Math.round(limitMs / 1000)} s`);
    await sleep(500);
  }
}

async function create(body: Record<string, unknown>, seconds: number) {
  const m = machine(await spend(seconds, () => api("POST", "/sandboxes", {
    region_id: region, labels: LABELS, idempotency_key: crypto.randomUUID(), wait_seconds: 3,
    lifecycle_policy: { timeout_seconds: seconds, on_timeout: "delete" }, ...body,
  })));
  try { await waitFor(`/sandboxes/${m.id}`, "running", 180_000); } catch (e) { await remove(m); throw e; }
  return m;
}

/** A new machine with its desktop open. If an account may not ask for the desktop at the start, it is opened by hand. */
export async function newDesk(body: Record<string, unknown> = {}, seconds = 1800) {
  const { desktop, ...plain } = DESK;
  const m = await create({ ...DESK, ...body }, seconds).catch((e) => {
    if ((e as ApiError).code !== "FEATURE_NOT_ENABLED") throw e;
    console.log(`Asking for a desktop at the start was refused (${e.message}). Opening one by hand instead.`);
    return create({ ...plain, ...body }, seconds);
  });
  try { await desktopReady(m, 120_000, true); } catch (e) { await remove(m); throw e; }
  return m;
}

export async function restore(snapshot: string, seconds = 600) {
  return running(await spend(seconds, () => api("POST", "/sandboxes/from-snapshot", {
    snapshot, region_id: region, labels: LABELS, idempotency_key: crypto.randomUUID(), wait_seconds: 3,
    lifecycle_policy: { timeout_seconds: seconds, on_timeout: "delete" },
  })));
}

/** Copies a running machine, memory included. Only machines created with `persistent: true` can be copied. */
export const COPY_NAME = "your-turn-copy-"; // the docs promise a copy keeps its source's time limit, but not its labels, so clean.ts finds copies by name
export const copy = async (m: Machine) =>
  running(await spend(limitOf(m.id) ?? 900, () => api("POST", `/sandboxes/${m.id}/fork`, {
    memory: true, name: COPY_NAME + crypto.randomUUID().slice(0, 8), idempotency_key: crypto.randomUUID(),
  })));

async function running(op: { id: string; toolbox_proxy_url: string; status: string }) {
  const m = machine(op);
  if (op.status !== "running") try { await waitFor(`/sandboxes/${m.id}`, "running"); } catch (e) { await remove(m); throw e; }
  return m;
}

/** Live views to close when their machine goes, whatever went wrong; an open one would keep the test from ending. */
export const openViews = new Map<string, () => void>();
export async function remove(m: { id: string }) {
  openViews.get(m.id)?.();
  try { await api("DELETE", `/sandboxes/${m.id}`); } catch (e) {
    if ((e as ApiError).status !== 404) return void console.error(`could not delete ${m.id}, it will expire by itself: ${(e as Error).message}`);
  }
  giveBack(m.id);
  return true;
}

/** Deletes a saved computer or an image. Daytona refuses while a machine made from it is still going away, so ask for a minute. */
export async function forget(kind: "snapshots" | "images", id: string) {
  for (const end = now() + 60_000; ; await sleep(2000)) try { return void (await api("DELETE", `/${kind}/${id}`)); } catch (e) {
    const { status } = e as ApiError;
    if (status === 404) return;
    if (status !== 409 || now() > end) throw e;
  }
}

/**
 * Waits for the desktop. Only a new machine may have one started (or restarted, once) by hand:
 * doing that to a restored one would hide that its open programs were lost.
 */
export async function desktopReady(m: Machine, limitMs = 60_000, isNew = false) {
  const began = now(), byHand = async (what: "start" | "restart") => {
    try { await tool(m, "POST", `/computeruse/${what}`, DESK.desktop); } catch (e) {
      if (!["DESKTOP_NOT_READY", "INTERNAL_SERVER_ERROR"].includes((e as ApiError).code)) throw e; // already starting, or just failed: the status below says why
    }
  };
  let started = false, restarted = false;
  while (true) {
    let missing: ApiError | undefined;
    const s = await tool(m, "GET", "/computeruse/status").catch((e) => {
      if ((e as ApiError).code !== "ADDON_UNAVAILABLE") throw e;
      missing = e; // the machine's desktop service may still be loading
      return { desktop: "unavailable" };
    });
    if (s.desktop === "ready") return;
    const why = s.cause?.message ? `: ${s.cause.message}` : "";
    if (s.desktop === "failed" && (!isNew || restarted)) throw new Error(`the desktop failed${why}`);
    if (s.desktop === "not_started" && !isNew) throw new Error("the machine came back without its desktop, so its open programs were lost");
    if (now() - began > limitMs) throw missing ?? new Error(`the desktop is ${s.desktop}, not ready in time${why}`);
    if (s.desktop === "not_started" && !started) { started = true; await byHand("start"); }
    else if (s.desktop === "failed") { restarted = true; await byHand("restart"); }
    await sleep(now() - began < 10_000 ? 250 : 1000);
  }
}

export const screenshot = async (m: Machine) => Buffer.from((await tool(m, "GET", "/computeruse/screenshot")).screenshot.replace(/^data:[^,]+,/, ""), "base64");
export const windows = async (m: Machine): Promise<string[]> =>
  (await tool(m, "GET", "/computeruse/display/windows")).windows.map((w: any) => w.title).filter(Boolean).sort();

export const start = (m: Machine, shellCommand: string) =>
  tool(m, "POST", "/processes", { kind: "exec", shellCommand, env: { DISPLAY: ":99" } });
export async function run(m: Machine, shellCommand: string, waitMs = 20_000) {
  const p = await tool(m, "POST", `/processes?waitMs=${waitMs}&logs=text`, { kind: "exec", shellCommand, env: { DISPLAY: ":99" } });
  return { done: p.state === "terminal", code: p.exitCode as number | null, out: (p.logs?.frames ?? []).map((f: any) => f.data).join("") };
}

/** Writes a file on a machine. In pieces, because one shell command holds about 128 KB. */
export async function put(m: Machine, path: string, data: string | Uint8Array) {
  const text = Buffer.from(data as Uint8Array).toString("base64"), pieces = text.match(/.{1,90000}/g) ?? [""];
  const said = await Promise.all(pieces.map((p, i) => run(m, `mkdir -p "$(dirname ${path})" && echo ${p} > ${path}.${1000 + i}`)));
  const r = said.find((x) => x.code !== 0) ?? (await run(m, `cat ${path}.1??? | base64 -d > ${path} && rm ${path}.1???`));
  if (r.code !== 0) throw new Error(`could not write ${path}: ${r.out}`);
}
export async function get(m: Machine, path: string) {
  const { url } = await api("POST", `/sandboxes/${m.id}/files/sign`, { method: "GET", path, expires_at: new Date(Date.now() + 300_000).toISOString() });
  const r = await fetch(url);
  if (!r.ok) throw new Error(`could not fetch ${path}: ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

/** Leaves a small program running. If it is still there after a restore or a copy, the machine's memory really came along. */
export const leaveRunning = (m: Machine) => start(m, "exec sleep 98765");
export async function stillRunning(m: Machine) {
  const r = await run(m, "(for p in /proc/[0-9]*/cmdline; do tr '\\0' ' ' < $p; echo; done) 2>/dev/null | grep -q '^sleep 98765' && echo STILL; echo END");
  if (!r.out.includes("END")) throw new Error("the look inside the machine was not ready in time");
  if (!r.out.includes("STILL")) throw new Error("the machine came back, but the program left running in it was gone");
}

/** True when neither a web page nor a bare address can be reached from inside the machine. */
export async function internetBlocked(m: Machine) {
  const r = await run(m, "command -v curl >/dev/null || echo NO-CURL; curl -sS -o /dev/null --connect-timeout 5 https://example.com && echo WEB; curl -sS -o /dev/null --connect-timeout 5 http://1.1.1.1 && echo IP; echo END");
  if (!r.done || !r.out.includes("END") || r.out.includes("NO-CURL")) throw new Error("the internet check did not finish");
  return !/WEB|IP/.test(r.out);
}

export const pct = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]; };
/** Daytona's own figure for this project this month, in dollars. Needs the "read spending" permission, and may lag behind. */
async function realSpend() {
  const month = new Date();
  month.setUTCDate(1);
  month.setUTCHours(0, 0, 0, 0);
  const host = process.env.DAYTONA_API_URL ?? "https://analytics.api.daytona.com";
  const url = `${host}/usage/spending/summary?from=${month.toISOString()}&to=${new Date(Date.now() + 3_600_000).toISOString()}`;
  return once<any>(url, "GET", undefined, {}).then((r) => `$${(r.data.list_cents.total / 100).toFixed(2)}`, () => "not available");
}

/** Saves a test's result. Every machine must be gone by now. Ends the test without a verdict if our own spending stop cut it short. */
export async function save(name: string, data: unknown) {
  await Bun.write(`${import.meta.dir}/results/${name}.json`, JSON.stringify({ at: new Date().toISOString(), stoppedByUs, toldToWait: waits, ...(data as object) }, null, 2));
  if (Object.keys(waits).length) console.log("Times Daytona said to ask again:", waits);
  console.log(`${spentLine()}. Daytona's own figure this month, before free credit: ${await realSpend()}`);
  if (stoppedByUs) {
    console.log("NO VERDICT: our own spending limit stopped this test part-way");
    process.exit(1);
  }
}
