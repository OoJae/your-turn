// A tiny VNC client: just enough to see and touch the live screen the way a visitor's browser does, with exact timings.
// It knows nothing about our Daytona key, so it can also run on a helper computer in the US (see probe.ts).
const TIMEOUT = 15_000;
const now = () => performance.now();

export type View = Awaited<ReturnType<typeof connect>>;
/** Opens a live view and finishes the VNC greeting. Only our own pretend computer asks where we come from (`origin`). */
export async function connect(address: string, limitMs = TIMEOUT, origin?: string) {
  const ws = new WebSocket(address, (origin ? { headers: { origin } } : undefined) as never), giveUp = now() + limitMs;
  ws.binaryType = "arraybuffer";

  let buffer = Buffer.alloc(0), chunks: Buffer[] = [], held = 0, failure: Error | undefined, wake = () => {};
  ws.onmessage = (e) => { const b = Buffer.from(e.data as ArrayBuffer); chunks.push(b); held += b.length; wake(); };
  ws.onclose = ws.onerror = () => { failure ??= new Error("live view closed or refused"); wake(); };
  const read = async (n: number, limitMs = TIMEOUT) => {
    const end = now() + limitMs;
    while (buffer.length + held < n) {
      if (failure) throw failure;
      const left = end - now();
      if (left <= 0) throw new Error(`live view was silent for ${limitMs} ms`);
      await new Promise<void>((ok) => { const timer = setTimeout(ok, left); wake = () => { clearTimeout(timer); ok(); }; });
    }
    if (held) { buffer = Buffer.concat([buffer, ...chunks]); chunks = []; held = 0; }
    const out = buffer.subarray(0, n);
    buffer = buffer.subarray(n);
    return out;
  };
  const send = (...bytes: number[]) => ws.send(new Uint8Array(bytes));
  const two = (n: number) => [n >> 8, n & 255];

  const greet = async () => {
    const soon = (n: number) => read(n, Math.max(1, giveUp - now()));
    if (!(await soon(12)).toString().startsWith("RFB ")) throw new Error("live view greeting was not VNC");
    ws.send(new TextEncoder().encode("RFB 003.008\n"));
    const kinds = [...(await soon((await soon(1))[0]))];
    if (!kinds.includes(1)) throw new Error(`live view wants a password (security types ${kinds.join(", ") || "none"})`);
    send(1);
    if ((await soon(4)).readUInt32BE() !== 0) throw new Error("live view refused us");
    send(1); // shared: other viewers may stay connected
    const init = await soon(24);
    await soon(init.readUInt32BE(20));
    return [init.readUInt16BE(0), init.readUInt16BE(2)];
  };
  const [width, height] = await greet().catch((e) => { ws.close(); throw e; });
  /** One byte a dot, uncompressed: easy to read, and about as small as a browser's compressed stream. Or four, for judging colours. */
  let bytes = 1;
  const format = (n: 1 | 4) => { bytes = n; send(0, 0, 0, 0, ...(n === 1 ? [8, 8, 0, 1, 0, 7, 0, 7, 0, 3, 5, 2, 0] : [32, 24, 0, 1, 0, 255, 0, 255, 0, 255, 0, 8, 16]), 0, 0, 0); };
  format(1);
  send(2, 0, 0, 1, 0, 0, 0, 0);

  const ask = (onlyChanges: boolean, w = width, h = height) => send(3, onlyChanges ? 1 : 0, 0, 0, 0, 0, ...two(w), ...two(h));
  /** The screen as this viewer shows it, one byte a pixel. */
  const screen = new Uint8Array(width * height);
  /** Pixels that differ from an earlier copy, inside one box [left, top, right, bottom]. */
  const differs = (old: Uint8Array, [x0, y0, x1, y1]: number[] = [0, 0, width, height]) => {
    let n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (screen[y * width + x] !== old[y * width + x]) n++;
    return n;
  };
  /** Reads one screen update and says how many pixels it carried. */
  async function update(limitMs = TIMEOUT, into: Uint8Array | Uint8ClampedArray = screen) {
    while (true) {
      const kind = (await read(1, limitMs))[0];
      if (kind === 0) {
        const count = (await read(3)).readUInt16BE(1);
        let pixels = 0;
        for (let i = 0; i < count; i++) {
          const r = await read(12), [x, y, w, h] = [0, 2, 4, 6].map((at) => r.readUInt16BE(at)), size = w * h;
          if (r.readInt32BE(8) !== 0) throw new Error("live view sent a picture format we did not ask for");
          const data = await read(size * bytes);
          for (let row = 0; row < h; row++) into.set(data.subarray(row * w * bytes, (row + 1) * w * bytes), ((y + row) * width + x) * bytes);
          pixels += size;
        }
        return pixels;
      }
      if (kind === 1) await read((await read(5)).readUInt16BE(3) * 6);
      else if (kind === 3) await read((await read(7)).readUInt32BE(3));
      else if (kind !== 2) throw new Error(`live view sent unknown message ${kind}`);
    }
  }
  const pointer = (buttons: number, x: number, y: number) => send(5, buttons, ...two(x), ...two(y));

  return {
    width, height, pointer, differs, copy: () => screen.slice(),
    close: () => ws.close(),
    down(sym: number, is: boolean) { send(4, Number(is), 0, 0, ...two(sym >>> 16), ...two(sym & 0xffff)); },
    key(sym: number) { for (const is of [true, false]) this.down(sym, is); },
    /** The whole screen, once. */
    async picture() { ask(false); while ((await update()) < width * height) { /* may arrive in parts */ } },
    /** The whole screen in full colour, the way the page gets it: red, green, blue and an unused byte. */
    async exact() {
      const data = new Uint8ClampedArray(width * height * 4);
      format(4);
      ask(false);
      for (let got = 0; got < width * height;) got += await update(TIMEOUT, data);
      format(1);
      return { data, width, height };
    },
    /** One round trip to the machine itself: it can only answer while it is running. */
    async ping(limitMs = TIMEOUT) { const t = now(); ask(false, 1, 1); await update(limitMs); return now() - t; },
    /** Runs an action and times the first real change on screen. Blinking cursors are too small to count. */
    async answer(act: () => void, minPixels = 2000, limitMs = 5000, box?: number[]) {
      const t = now(), before = screen.slice();
      act();
      while (true) {
        ask(true);
        const left = limitMs - (now() - t);
        if (left <= 0) throw new Error(`no visible answer in ${limitMs} ms`);
        try { await update(left); } catch (e) { throw new Error(`${(e as Error).message}, with ${differs(before, box)} pixels changed`); }
        if (differs(before, box) >= minPixels) return Math.round(now() - t);
      }
    },
  };
}
export const F10 = 0xffc7, ESCAPE = 0xff1b;
