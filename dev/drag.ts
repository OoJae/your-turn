// Does the live screen survive a window being dragged about? It once didn't: Daytona's screen server (x11vnc) crashed on the first drag.
// Usage: bun dev/drag.ts us [times] [computers]     RESTART=1 restarts the screen server first
import { desktopReady, remove, restore, run } from "../spike/daytona";
import { viewAddress } from "../spike/view";
const { snapshot } = await Bun.file(`${import.meta.dir}/../spike/results/turn-us.json`).json(), times = Number(process.argv[3] ?? 5);
async function one(n: number) {
const m = await restore(snapshot, 300);
const viewer = () => run(m, "pgrep -f '[l]ibexec/x11vnc' | tr '\\n' ' '").then((r) => r.out.trim());
try {
  await desktopReady(m);
  if (process.env.RESTART) { await run(m, "pkill -f '[l]ibexec/x11vnc'; sleep 1; for i in $(seq 40); do pgrep -f '[l]ibexec/x11vnc' >/dev/null && break; sleep 0.25; done; sleep 1"); }
  let before = await viewer();
  const address = await viewAddress(m);
  for (let i = 0; i < times; i++) {
    const ws = new WebSocket(address); ws.binaryType = "arraybuffer";
    let got = 0, closed = "", hello = 0;
    const send = (...b: number[]) => ws.readyState === 1 && ws.send(new Uint8Array(b)), two = (n: number) => [n >> 8, n & 255];
    ws.onclose = (e) => { closed = `closed ${e.code} ${e.reason} after ${got} bytes`; };
    ws.onmessage = (e) => { const b = new Uint8Array(e.data as ArrayBuffer); got += b.length; hello++;
      if (hello === 1) ws.send("RFB 003.008\n".split("").map((c) => c.charCodeAt(0)).reduce((a, c, k) => (a[k] = c, a), new Uint8Array(12)));
      else if (hello === 2) send(1); else if (hello === 3) send(1);
      else if (hello === 4) { send(2, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 0); send(3, 0, 0, 0, 0, 0, ...two(1280), ...two(720)); }
      else send(3, 1, 0, 0, 0, 0, ...two(1280), ...two(720)); };
    await Bun.sleep(4000);
    const mouse = (x: number, y: number, b: number) => send(5, b, ...two(x), ...two(y));
    const dx = i % 2 ? 250 : -250, x0 = i % 2 ? 750 : 1000, y0 = i % 2 ? 90 : 66;
    mouse(x0, y0, 0); await Bun.sleep(50); mouse(x0, y0, 1);
    for (let k = 1; k <= 15; k++) { mouse(x0 + (dx * k) / 15, y0 + ((i % 2 ? -24 : 24) * k) / 15, 1); await Bun.sleep(16); }
    mouse(x0 + dx, y0 + (i % 2 ? -24 : 24), 0);
    await Bun.sleep(3000);
    const after = await viewer();
    console.log(`computer ${n}, drag ${i + 1}:`, closed || "still open", after === before ? "same server" : `THE SCREEN SERVER WAS REPLACED (${before} -> ${after || "gone"})`);
    before = after;
    ws.close();
  }
} finally { await remove(m); }
}
await Promise.all(Array.from({ length: Number(process.argv[4] ?? 1) }, (_, n) => one(n + 1)));
