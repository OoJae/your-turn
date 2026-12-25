// Lines that go silent without closing. A browser notices that after minutes, and Convex's own client after one: longer than our whole film.
let patience = 6000; // ms that we wait for a word. It grows on a line that turned out to be slow.
const wait = (ms: number) => { patience = Math.min(40_000, Math.max(6000, ms)); };
const SIGN = 15_000; // Convex sends a sign of life this often

/** Leaves a line that says nothing for too long. Start it again at every sign of life. */
export function countdown(leave: () => void) {
  let id = 0;
  const stop = () => clearTimeout(id);
  return { stop, start: (more = 0) => { stop(); id = window.setTimeout(() => { wait(2 * patience); leave(); }, patience + more); } };
}

/** For Convex's client: a connection that counts as closed once it is silent. The client then opens another, and asks again whatever got no answer. */
export function Line(url: string) {
  const line = new WebSocket(url), send = line.send.bind(line); let asked: number | undefined;
  const silence = countdown(() => {
    const { onclose } = line; line.onopen = line.onmessage = line.onerror = line.onclose = null; line.close(); // its own goodbye may take minutes
    onclose?.call(line, new CloseEvent("close", { code: 4000, reason: "it went silent" }));
  });
  silence.start();
  line.addEventListener("message", () => { if (asked !== undefined) wait(5 * (performance.now() - asked)); asked = undefined; silence.start(SIGN); });
  line.addEventListener("close", silence.stop);
  line.send = (words) => { send(words); if (asked === undefined) { asked = performance.now(); silence.start(); } };
  return line;
}

/** Downloads a file, and hands over each part as it comes. If the line breaks or goes silent, it goes on where it stopped. */
export async function download(url: string, take: (part: Uint8Array<ArrayBuffer>) => void) {
  for (let here = 0, tries = 0; ; await new Promise((r) => setTimeout(r, 500 * 2 ** tries))) {
    const stop = new AbortController(), silence = countdown(() => stop.abort()); silence.start();
    try {
      const r = await fetch(url, { signal: stop.signal, headers: here ? { Range: `bytes=${here}-` } : {} });
      if (r.status === 416) return; // it broke after the very last byte
      if (!r.ok) throw new Error(`${url} is missing: ${r.status}`);
      let known = r.status === 206 ? 0 : here; // some hosts can't send the rest of a file, only all of it again
      for (const reader = r.body!.getReader(); ;) {
        const { done, value } = await reader.read(); if (done) return;
        const news = value.subarray(Math.min(known, value.length)); known -= value.length - news.length; here += news.length; silence.start();
        if (news.length) { tries = 0; take(news); }
      }
    } catch (e) { if (++tries > 5) throw e; } finally { silence.stop(); }
  }
}
/** A small file, all at once. */
export async function file(url: string, type = "") { const parts: Uint8Array<ArrayBuffer>[] = []; await download(url, (p) => parts.push(p)); return new Blob(parts, { type }); }
