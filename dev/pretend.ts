// A pretend cloud computer for building the page without spending credit. It speaks enough VNC for the real viewer (noVNC) and answers the
// lesson's clicks with the film's own pictures of what the real one did. Only for development and tests: visitors never see it.
import { CANVAS, dropper, FILMED, LEVELS, likeness, OK, onPhoto, placeAt } from "../lessons/old-photo";
import { colourAt } from "../src/live/compare";
import { darkroom, dotAt, hang, late, type Own, type Room, type Screen } from "./darkroom";
import { KitComputer, startOf } from "./pretend-kit";
import { ListComputer, start as list } from "./pretend-list";
import { PosterComputer, start as poster } from "./pretend-poster";
import { filmed, unpack } from "./webp";

const F = `${import.meta.dir}/../public/film`, W = 1280, H = 720;
const load = async (name: string, folder = F) => unpack(await Bun.file(`${folder}/after-${name}.webp`).bytes()), spare = (name: string) => load(name, `${import.meta.dir}/pictures`);
const start = await filmed(), clicked = Object.fromEntries(await Promise.all(Object.keys(FILMED).map(async (n) => [n, await load(n)] as const)));
// As the visitor left it, and after one, two, three and four undos.
const kept: Buffer[] = await Promise.all(["ok", "undo1", "undo2", "undo3", "undo"].map(spare));
const under = await spare("drag"); // GIMP's tools beside the photo, as they look under the open box
const reset = Buffer.from(start); for (let y = CANVAS.y; y < CANVAS.y + CANVAS.h; y++) kept[1].copy(reset, (y * W + CANVAS.x) * 4, (y * W + CANVAS.x) * 4, (y * W + CANVAS.x + CANVAS.w) * 4); // the box without the teacher's settings: the photo is dark again
const early = Buffer.from(kept[0]); for (let y = CANVAS.y; y < CANVAS.y + CANVAS.h; y++) start.copy(early, (y * W + CANVAS.x) * 4, (y * W + CANVAS.x) * 4, (y * W + CANVAS.x + CANVAS.w) * 4); // OK before any click: brighter, and still pink
const CANCEL = 1137, RESET = 1046; // the buttons left of OK

/** `photo` is the screen with the Levels box where the teacher left it, `box` how far the visitor dragged it, and `back` how many steps are undone, once it is closed. `lost`: it was closed without OK. `own`: a photo of the visitor's own took the lesson's place. `other`: it is the computer of the lesson with the guest list or of the one with the sail, and the rest means nothing. */
type State = { photo: Buffer; box: [number, number]; back?: number; lost?: boolean; own?: Own; other?: ListComputer | PosterComputer | KitComputer };
const first = (d: State) => (d.other instanceof ListComputer ? list : d.other instanceof KitComputer ? startOf(d.other.kit.id)! : d.other ? poster : start); // how its lesson begins
type Data = State & { me: string; watch?: boolean; kind: string; stage: number; buffer: Buffer; goal: Buffer; screen: Buffer; sent?: Buffer; wanted: boolean; flows: boolean; part: number[]; asked: number[][]; mark?: number; free: number; small: boolean; down?: [number, number]; ctrl: boolean; runs?: ReturnType<typeof setInterval> };
/** What a computer looked like when its line broke, by the kind of the line: "drop" breaks by itself after the first change, "keep" whenever a check closes it. */
const dropped = new Map<string, State>(), screens = new Map<string, Bun.ServerWebSocket<Data>>(); // by the name of the visitor who looks at it
const friends = new Map<string, Set<Bun.ServerWebSocket<Data>>>(); // who else looks at that visitor's computer. They only watch
export function newScreen(kind: string, me = "", watch = false, lesson = ""): Data {
  const theirs = watch && screens.get(me)?.data; if (theirs) return { ...newScreen(""), me, watch, screen: theirs.screen, goal: theirs.screen };
  const state: State = dropped.get(kind) ?? { photo: kind === "wrong" ? clicked.sail : start, box: [0, 0], other: lesson === "list" ? new ListComputer(kind === "wrong") : lesson === "poster" ? new PosterComputer(kind === "wrong") : startOf(lesson) ? new KitComputer(lesson, kind === "wrong") : undefined };
  const screen = paint(state);
  return { ...state, me, kind, stage: 0, buffer: Buffer.alloc(0), goal: screen, screen, wanted: false, flows: false, part: [0, 0, W, H], asked: [], free: 0, small: false, ctrl: false };
}
/** What the computer shows. */
function paint({ photo, box: [dx, dy], back, lost, own, other }: State) {
  if (other) return other.picture;
  if (own) return hang(own, own.open ? start : kept[0], W);
  if (lost) return kept[1];
  if (back !== undefined) return back || photo !== start ? kept[back] : early;
  if (!dx && !dy) return photo;
  const out = Buffer.from(photo), copy = (from: Buffer, dx: number, dy: number) => { // the box's place in `from`, line by line
    const cut = Math.max(0, -LEVELS.x - dx), long = Math.min(LEVELS.w, W - LEVELS.x - dx) - cut;
    for (let y = Math.max(LEVELS.y, -dy); long > 0 && y < LEVELS.y + LEVELS.h && y + dy < H; y++) from.copy(out, ((y + dy) * W + LEVELS.x + dx + cut) * 4, (y * W + LEVELS.x + cut) * 4, (y * W + LEVELS.x + cut + long) * 4);
  };
  copy(under, 0, 0); copy(photo, dx, dy);
  return out;
}

/** GIMP draws the photo in pieces, with pauses between them. The page must not take a pause for the end, so this does the same. */
const PIECES = [0, 120, 240, 640, 760]; // ms, measured on a real one
function draw(ws: Bun.ServerWebSocket<Data>, next: Buffer, late = 0) {
  const d = ws.data; d.goal = next;
  if (d.small) { d.screen = next; return; } // the crowd's viewers only want to see it change
  PIECES.forEach((ms, i) => setTimeout(() => {
    if (d.goal !== next) return; // something newer is being drawn
    const from = Math.floor((H * i) / PIECES.length) * W * 4, to = Math.floor((H * (i + 1)) / PIECES.length) * W * 4, out = Buffer.from(d.screen);
    next.copy(out, from, from, to); d.screen = i === PIECES.length - 1 ? next : out; send(ws);
    for (const w of friends.get(d.me) ?? []) { w.data.screen = d.screen; send(w); }
  }, 60 + ms + late));
}

/** Sends what is new. Like the real one it never answers a question about one dot before the news that is older than the question. */
function send(ws: Bun.ServerWebSocket<Data>) {
  const d = ws.data, news = d.sent !== d.screen, boxes: number[][] = [], busy = d.free - Date.now();
  if (busy > 0) return void setTimeout(() => send(ws), busy);
  if (d.wanted && news) { boxes.push(d.part); if (d.part[2] === W && d.part[3] === H) d.sent = d.screen; }
  else if (d.wanted && d.mark !== undefined && !d.small) boxes.push([d.mark, 119, 16, 14]); // GIMP's rulers follow the mouse, so something always moves
  if (boxes.length) { d.wanted = d.flows; d.mark = undefined; }
  if (!news || boxes.length || d.small) boxes.push(...d.asked.splice(0));
  if (!boxes.length) return;
  const head = Buffer.alloc(4); head.writeUInt16BE(boxes.length, 2);
  pass(ws, Buffer.concat([head, ...boxes.flatMap(([x, y, w, h]) => { const b = Buffer.alloc(12); [x, y, w, h].forEach((n, i) => b.writeUInt16BE(n, 2 * i)); return [b, dots(d.screen, x, y, w, h, d.small)]; })])); // unpacked
}
/** The visitor's line. "slow4": all of it 4 s late once it is connected. "slow2-busy": the computer is busy too, and answers a click only after 2 s. "far1": a second for every answer, from the first knock on. "thin": 1 MB a second, so one picture takes 4 s. "dead": nothing comes any more after a click on the jacket, or after the first change in another lesson. */
function pass(ws: Bun.ServerWebSocket<Data>, out: Buffer) {
  const d = ws.data, size = 1 << 16;
  if (late(d.kind)) setTimeout(() => ws.send(out), late(d.kind));
  else if (d.kind === "thin") for (let i = 0; i < out.length; i += size) { d.free = Math.max(d.free, Date.now()) + 65; setTimeout(() => ws.send(out.subarray(i, i + size)), d.free - Date.now()); }
  else if (d.kind !== "dead" || (d.other ? d.goal === first(d) : !d.photo.equals(clicked.jacket))) ws.send(out);
}
/** The greetings before the first picture: three questions and answers. */
const greet = (ws: Bun.ServerWebSocket<Data>, words: Uint8Array) => void (ws.data.kind.startsWith("far") ? setTimeout(() => ws.send(words), late(ws.data.kind)) : ws.send(words));
/** Four bytes a dot for the page's viewer. One (3 bits red, 3 green, 2 blue) for the crowd's. */
function dots(screen: Buffer, x: number, y: number, w: number, h: number, small: boolean) {
  if (!small && w === W && h === H) return screen;
  const out = Buffer.alloc(w * h * (small ? 1 : 4));
  for (let v = 0, k = 0; v < h; v++) for (let u = 0; u < w; u++) {
    const i = ((y + v) * W + x + u) * 4;
    if (small) out[k++] = (screen[i] >> 5 << 5) | (screen[i + 1] >> 5 << 2) | (screen[i + 2] >> 6); else k += screen.copy(out, k, i, i + 4);
  }
  return out;
}
const seen = { data: new Uint8ClampedArray(start.buffer, start.byteOffset, start.length), width: W, height: H };
/** What the real program showed after a click like that, or nothing if it is not on the photo. */
function answer(x: number, y: number) {
  const on = onPhoto([x, y]);
  return on && clicked[likeness(dropper(colourAt(seen, [x, y], 2)), placeAt(on))];
}

/** The darkroom works on the screen of the visitor who came in with it. */
const room = darkroom((me): Screen | undefined => {
  const ws = screens.get(me), d = ws?.data; if (!ws || !d) return;
  return {
    get own() { return d.own; },
    poster: d.other instanceof PosterComputer ? d.other : undefined, kit: d.other instanceof KitComputer ? d.other : undefined,
    drawn() { draw(ws, paint(d)); },
    hang(own) { d.own = own; draw(ws, paint(d)); },
    reopened(stage) { if (stage === "open Levels") Object.assign(d, { photo: reset, box: [0, 0], lost: undefined, back: undefined }); if (stage === "brighter") d.photo = start; draw(ws, paint(d)); },
  };
});
const inRoom = (ws: Bun.ServerWebSocket<Data | Room>): ws is Bun.ServerWebSocket<Room> => "room" in ws.data;
export const visits: Bun.WebSocketHandler<Data | Room> = {
  open(ws) { if (!inRoom(ws)) void pretend.open!(ws as Bun.ServerWebSocket<Data>); },
  message(ws, message) { if (inRoom(ws)) room.message(ws, message); else void pretend.message!(ws as Bun.ServerWebSocket<Data>, message); },
  close(ws) { if (!inRoom(ws)) friends.get((ws.data as Data).me)?.delete(ws as Bun.ServerWebSocket<Data>); if (!inRoom(ws) && ws.data.kind.startsWith("keep")) { const { photo, box, back, lost, own, other } = ws.data as Data; dropped.set(ws.data.kind, { photo, box, back, lost, own, other }); } },
};

export const pretend: Bun.WebSocketHandler<Data> = {
  open(ws) { const { me, watch } = ws.data; if (watch) friends.set(me, (friends.get(me) ?? new Set()).add(ws)); else if (me) screens.set(me, ws); greet(ws, Buffer.from("RFB 003.008\n")); },
  message(ws, message) {
    const d = ws.data; d.buffer = Buffer.concat([d.buffer, Buffer.from(message as Buffer)]);
    const take = (n: number) => { if (d.buffer.length < n) return; const b = d.buffer.subarray(0, n); d.buffer = d.buffer.subarray(n); return b; };
    for (;;) {
      if (d.stage === 0) { if (!take(12)) return; greet(ws, new Uint8Array([1, 1])); d.stage = 1; }
      else if (d.stage === 1) { if (!take(1)) return; greet(ws, new Uint8Array(4)); d.stage = 2; }
      else if (d.stage === 2) {
        if (!take(1)) return;
        const b = Buffer.alloc(24 + 7); b.writeUInt16BE(W, 0); b.writeUInt16BE(H, 2); b.set([32, 24, 0, 1, 0, 255, 0, 255, 0, 255, 0, 8, 16], 4); b.writeUInt32BE(7, 20); b.write("pretend", 24);
        greet(ws, b); d.stage = 3;
      } else {
        const kind = d.buffer[0], long = kind === 0 ? 20 : kind === 2 ? (d.buffer.length < 4 ? 4 : 4 + 4 * d.buffer.readUInt16BE(2)) : kind === 3 ? 10 : kind === 4 ? 8 : kind === 5 ? 6 : kind === 6 ? (d.buffer.length < 8 ? 8 : 8 + d.buffer.readUInt32BE(4)) : kind === 150 ? 10 : 1;
        if (kind === undefined || d.buffer.length < long) return;
        const m = take(long)!;
        if (d.watch && (kind === 4 || kind === 5)) { console.error("a friend's page touched the computer by itself"); return ws.close(); } // whatever a friend does goes through the visitor's page
        if (kind === 0) d.small = m[4] === 8;
        if (kind === 2 && Array.from({ length: m.readUInt16BE(2) }, (_, i) => m.readInt32BE(4 + 4 * i)).includes(-313)) ws.send(new Uint8Array([150])); // this viewer can take news without asking for it each time, as the real one sends it
        if (kind === 150) d.flows = d.wanted = m[1] === 1;
        if (kind === 3) {
          const part = [2, 4, 6, 8].map((at) => m.readUInt16BE(at));
          if (part[2] * part[3] === 1) d.asked.push(part); else { d.wanted = true; d.part = part; if (!m[1]) d.sent = undefined; }
        }
        if (kind === 4) {
          const key = m.readUInt32BE(4), down = m[1] === 1; d.other?.key(key, down);
          if (key === 0xffe3) d.ctrl = down;
          if (down && d.ctrl && d.back !== undefined && (key === 0x7a || key === 0x79)) d.back = Math.max(0, Math.min(kept.length - 1, d.back + (key === 0x7a ? 1 : -1))); // Ctrl+Z and Ctrl+Y
        }
        let dragged = 0; // ms. From far away, a window that somebody drags gets there half a second after their mouse.
        if (kind === 5) {
          const x = m.readUInt16BE(2), y = m.readUInt16BE(4), pressed = !!(m[1] & 1);
          d.mark = Math.max(0, Math.min(W - 16, x - 8));
          if (d.other) { if (d.kind === "deaf") { if (d.down && !pressed) d.kind = ""; d.down = pressed ? [x, y] : undefined; } else d.other.mouse(x, y, pressed); } // the first click gets lost
          else if (pressed && !d.down) d.down = [x, y];
          else if (!pressed && d.down) {
            const [a, b] = d.down, [dx, dy] = d.box; d.down = undefined;
            const over = (x: number, y: number) => x >= LEVELS.x && y >= LEVELS.y && x < LEVELS.x + LEVELS.w && y < LEVELS.y + LEVELS.h; // in the box, as if it had never moved
            const on = (middle: number) => Math.abs(x - dx - middle) < 40 && Math.abs(y - dy - OK[1]) < 14;
            if (d.own) {
              if (!d.own.open) { /* nothing to click */ }
              else if (!over(a, b)) d.own = { ...d.own, pick: dotAt(d.own, [x, y]) ?? d.own.pick };
              else if (on(OK[0]) || on(CANCEL) || on(RESET)) d.own = { ...(on(OK[0]) ? d.own : { shot: d.own.shot }), open: on(RESET) };
            } else if (d.back !== undefined || d.lost) { /* the box is closed */ }
            else if (over(a - dx, b - dy)) {
              if (b - dy < LEVELS.y + LEVELS.bar) { d.box = [dx + x - a, dy + y - b]; dragged = 500; }
              else if (on(OK[0])) d.back = 0; else if (on(CANCEL)) d.lost = true; else if (on(RESET)) d.photo = reset;
            } else if (d.kind === "deaf") d.kind = ""; // the first click gets lost
            else d.photo = answer(x, y) ?? d.photo;
          }
        }
        if (kind === 4 || kind === 5) { const next = paint(d); if (!next.equals(d.goal)) draw(ws, next, kind === 5 && d.kind.endsWith("-busy") ? 2000 : dragged); }
        if (d.other instanceof KitComputer && d.other.playing && !d.runs) d.runs = setInterval(() => { const c = d.other as KitComputer; if (!c.playing || ws.readyState !== 1) { clearInterval(d.runs); d.runs = undefined; } d.goal = d.screen = paint(d); send(ws); }, 150); // the playhead
        if (d.kind.startsWith("drop") && d.screen !== first(d) && !dropped.has(d.kind)) { dropped.set(d.kind, { photo: d.photo, box: d.box, back: d.back, other: d.other }); ws.close(); return; }
        setTimeout(() => send(ws), 60);
      }
    }
  },
};
