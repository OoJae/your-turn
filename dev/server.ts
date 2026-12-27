// Stands in for Convex while the page is built on this Mac: hands out one computer per visitor and takes it back. It keeps the Daytona key.
// Usage: bun dev/server.ts us       real computers, on the free credit
//        PRETEND=1 bun dev/server.ts us     the pretend one. The page's address may ask for trouble: ?pretend=late, never, wrong or drop
import { late, newRoom } from "./darkroom";
import { newScreen, visits } from "./pretend";
import { SHELF } from "../lessons/shelf";

const PORT = Number(process.env.PORT ?? 5184), PAGES = (process.env.PAGE ?? "http://localhost:5183").split(","), fake = process.env.PRETEND === "1", SECONDS = 180;
const real = fake ? undefined : { ...(await import("../spike/daytona")), ...(await import("../spike/view")) };
/** The saved computer of the lesson that the page asking for one shows. */
const saved = async (page: string): Promise<string> => { const path = new URL(page).pathname.replace(/^\/|(\.html)?\/?$/g, ""), { kind } = SHELF.find((l) => l.page === path)!; return (await Bun.file(`${import.meta.dir}/../spike/results/turn${kind}-us.json`).json()).snapshot; };
const given = new Map<string, { end: () => void }>();
let count = 0;

Bun.serve({
  port: PORT, hostname: "127.0.0.1", idleTimeout: 60, websocket: { ...visits, maxPayloadLength: 1 << 24 } as any,
  async fetch(request, server) {
    const { pathname, searchParams } = new URL(request.url);
    if (pathname === "/api/kind") return new Response(fake ? "pretend" : "real"); // for dev/pretending.ts
    // Only our own page may ask. Any other site open in this browser could otherwise start computers here.
    if (!PAGES.includes(request.headers.get("origin") ?? "")) return new Response("not our page", { status: 403 });
    if (fake && (pathname === "/screen" || pathname === "/photo")) {
      const kind = searchParams.get("kind") ?? "", me = searchParams.get("me") ?? "";
      if (kind.startsWith("far")) await Bun.sleep(3 * late(kind)); // reaching the computer, agreeing on a cipher, and asking for the screen
      return server.upgrade(request, { data: pathname === "/photo" ? newRoom(me, kind) : newScreen(kind, me, searchParams.has("watch"), searchParams.get("lesson") ?? "") } as any) ? undefined : new Response("no", { status: 400 });
    }
    if (request.method !== "POST") return new Response("not found", { status: 404 });
    if (pathname === "/api/turns") {
      if (given.size >= 5) return Response.json({ busy: true }, { status: 503 }); // while building, never more than five at once
      const kind = searchParams.get("pretend") ?? "", number = ++count, asked = Date.now();
      try {
        if (!real) {
          await Bun.sleep(kind === "late" ? 14_000 : kind === "never" ? 60_000 : 2500);
          return Response.json({ id: `pretend-${number}`, number, address: `ws://127.0.0.1:${PORT}/screen?me=${number}&kind=${kind === "drop" ? `drop${number}` : kind}`, startedAt: Date.now(), endsAt: Date.now() + SECONDS * 1000 });
        }
        const m = await real.restore(await saved(request.headers.get("referer") ?? ""), SECONDS + 30), end = () => { clearTimeout(timer); given.delete(m.id); void real.remove(m); };
        const timer = setTimeout(end, SECONDS * 1000 + 5000);
        given.set(m.id, { end });
        const address = await real.viewAddress(m).catch((e) => { end(); throw e; });
        if (request.signal.aborted) { end(); return new Response(null, { status: 499 }); } // the visitor left before the answer came
        console.log(`computer ${number} handed over after ${Date.now() - asked} ms`);
        return Response.json({ id: m.id, number, address, startedAt: Date.now(), endsAt: Date.now() + SECONDS * 1000 });
      } catch (e) { console.error((e as Error).message); return Response.json({ busy: true }, { status: 503 }); }
    }
    const back = pathname.match(/^\/api\/turns\/([\w-]+)\/end$/);
    if (back) { given.get(back[1])?.end(); return Response.json({}); }
    return new Response("not found", { status: 404 });
  },
});
const stop = async () => { for (const g of given.values()) g.end(); await Bun.sleep(1500); process.exit(); };
process.on("SIGINT", stop); process.on("SIGTERM", stop);
console.log(`${fake ? "pretend" : "real"} computers on http://127.0.0.1:${PORT}`);
