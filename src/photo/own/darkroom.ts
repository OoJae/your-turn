// The page's line to the darkroom inside the visitor's computer (machine/darkroom.py). A photo goes in, the teacher's hand works on it, and the
// finished photo comes out. It uses the same address as the live screen, so the photo never touches a computer of ours.
/** `no`: why it didn't work. `fresh`: GIMP has to start again, which takes a while. `hand`: where it is, and whether it presses. */
export type Said = { ok?: string; no?: string; fresh?: boolean; took?: number; stage?: string; hand?: [x: number, y: number, down: number]; size?: number; body?: Uint8Array<ArrayBuffer> };

const PIECE = 1 << 16, SILENCE = 12_000, FRESH = 45_000; // bytes in one message, and ms without any sign of life before we give up
export class Darkroom {
  private line: WebSocket; private open: Promise<void>; private kept: Uint8Array<ArrayBuffer> = new Uint8Array(0); private coming?: Said;
  private say: (said: Said) => void = () => {}; private fail: (e: Error) => void = () => {}; private life = performance.now(); private patience = SILENCE; private busy = false; private watch = 0 as unknown as ReturnType<typeof setInterval>;
  constructor(address: string) {
    const to = new URL(address); to.pathname = to.pathname.replace(/[^/]*$/, "photo");
    const line = this.line = new WebSocket(to.href); line.binaryType = "arraybuffer";
    this.open = new Promise((ok, no) => { line.addEventListener("open", () => ok()); line.addEventListener("close", () => no(new Error("the darkroom's door is shut"))); }); this.open.catch(() => {});
    line.addEventListener("close", () => { clearInterval(this.watch); this.fail(new Error("the line to the darkroom broke")); });
    line.addEventListener("message", (e) => { this.life = performance.now(); this.hear(new Uint8Array(e.data)); });
    let waiting = 0; // bytes that the browser hasn't sent yet. On a slow line they are the only sign that something moves.
    this.watch = setInterval(() => { if (line.bufferedAmount !== waiting) { waiting = line.bufferedAmount; this.life = performance.now(); } if (this.busy && performance.now() - this.life > this.patience) { this.close(); this.fail(new Error("the darkroom went silent")); } }, 500);
  }
  /** Sends a job, and waits until it is done. `note` hears what happens in the meantime. */
  async job(words: object, body?: Uint8Array<ArrayBuffer>, note: (said: Said) => void = () => {}): Promise<Said> {
    const done = new Promise<Said>((ok, no) => {
      this.fail = no;
      this.say = (said) => { if (said.fresh) this.patience = FRESH; if (said.ok || said.body) ok(said); else if (said.no) no(new Error(`the darkroom says: ${said.no}`)); else note(said); };
    });
    done.catch(() => {}); this.life = performance.now(); this.busy = true;
    await this.open; this.life = performance.now();
    if (this.line.readyState !== WebSocket.OPEN) throw new Error("the line to the darkroom broke");
    this.line.send(new TextEncoder().encode(`${JSON.stringify({ ...words, ...(body && { size: body.length }) })}\n`));
    for (let i = 0; body && i < body.length; i += PIECE) this.line.send(body.subarray(i, i + PIECE));
    return done.finally(() => { this.busy = false; });
  }
  /** A line of words, and after some of them a file. The messages may be cut anywhere. */
  private hear(part: Uint8Array) {
    const all = new Uint8Array(this.kept.length + part.length); all.set(this.kept); all.set(part, this.kept.length); this.kept = all;
    for (;;) {
      if (this.coming) {
        const { size = 0 } = this.coming; if (this.kept.length < size) return;
        const said = { ...this.coming, body: this.kept.slice(0, size) }; this.coming = undefined; this.kept = this.kept.slice(size); this.say(said);
      } else {
        const end = this.kept.indexOf(10); if (end < 0) return;
        let said: Said; try { said = JSON.parse(new TextDecoder().decode(this.kept.subarray(0, end))); } catch { this.close(); return this.fail(new Error("that isn't the darkroom")); }
        this.kept = this.kept.slice(end + 1);
        if (said.size) this.coming = said; else this.say(said);
      }
    }
  }
  close() { clearInterval(this.watch); this.line.close(); }
}
