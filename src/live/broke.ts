// If this page breaks, we want to know. Only errors in our own files count, not those of somebody's browser extensions, and three a visit at most.
import { desk } from "./desk";

/** The first place in our own files that an error's trace names, without the address before it. */
export const ours = (trace: string, origin: string) => trace.split(origin).slice(1).map((t) => t.match(/^\/(?:assets|src)\/[\w./-]+(?:\?[\w=&.]*)?:\d+:\d+/)?.[0].replace(/\?[^:]*/, "")).find(Boolean);
let told = 0;
function tell(error: unknown) {
  if (!(error instanceof Error) || told >= 3) return;
  const where = ours(error.stack ?? "", location.origin); if (!where) return;
  told++; desk.broke(`${error.name}: ${error.message}`, where);
}
addEventListener("error", (e) => tell((e as ErrorEvent).error));
addEventListener("unhandledrejection", (e) => tell((e as PromiseRejectionEvent).reason));
