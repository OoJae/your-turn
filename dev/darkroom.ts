// The pretend computer's darkroom (see pretend.ts). It speaks the language of machine/darkroom.py, and follows GIMP's own rule for the colours. Only for development and tests.
import { PNG } from "pngjs";
import { CANVAS, GREY, type Spot, type Step } from "../lessons/old-photo";
import { fileOf, type KitComputer, soundOf } from "./pretend-kit";
import { poster, type PosterComputer } from "./pretend-poster";

export type Shot = { data: Buffer; width: number; height: number }; // red, green, blue, see-through
/** The visitor's photo as the pretend GIMP has it. `white`: where the triangle is. `pick`: the dot that the dropper took. `open`: whether the Levels box is. */
export type Own = { shot: Shot; white?: number; pick?: number[]; open: boolean };

const light = (v: number) => Math.max(1e-5, v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4), shade = (l: number) => Math.round(255 * (l <= 0.0031308 ? 12.92 * l : 1.055 * Math.min(1, l) ** (1 / 2.4) - 0.055));
/** GIMP's Levels in linear light, with the grey dropper: what becomes of each red, green and blue. */
function developed({ shot, white = 1, pick }: Own): Shot {
  const grey = pick && Math.log(0.2225 * light(pick[0]) + 0.7169 * light(pick[1]) + 0.0606 * light(pick[2])), curves = [0, 1, 2].map((c) => Array.from({ length: 256 }, (_, v) => shade(light(v) ** (grey ? grey / Math.log(light(pick[c])) : 1) / white)));
  const data = Buffer.from(shot.data); for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) data[i + c] = curves[c][data[i + c]];
  return { ...shot, data };
}
const place = ({ width, height }: Shot) => { const k = Math.min((CANVAS.w - 24) / width, (CANVAS.h - 12) / height), w = Math.round(width * k), h = Math.round(height * k); return { k, x: CANVAS.x + Math.round((CANVAS.w - w) / 2), y: CANVAS.y + Math.round((CANVAS.h - h) / 2), w, h }; };
const hung = new WeakMap<Own, Buffer>(); // one picture for each state, however often the mouse moves
/** GIMP's window with this photo in it. `frame`: how the window looks with or without the box. */
export function hang(own: Own, frame: Buffer, screen: number) {
  const ready = hung.get(own); if (ready) return ready;
  const out = Buffer.from(frame), { data, width, height } = developed(own), { k, x, y, w, h } = place(own.shot), grey = frame.subarray((GREY[1] * screen + GREY[0]) * 4, (GREY[1] * screen + GREY[0]) * 4 + 4);
  for (let v = CANVAS.y; v < CANVAS.y + CANVAS.h; v++) for (let u = CANVAS.x; u < CANVAS.x + CANVAS.w; u++) {
    const on = u >= x && v >= y && u < x + w && v < y + h, i = on ? (Math.min(height - 1, Math.floor((v - y) / k)) * width + Math.min(width - 1, Math.floor((u - x) / k))) * 4 : 0;
    (on ? data : grey).copy(out, (v * screen + u) * 4, i, i + 4);
  }
  hung.set(own, out); return out;
}
/** The dot of the photo under a place on the screen. It is the photo without the changes, because "Sample merged" is off. */
export function dotAt({ shot }: Own, [u, v]: Spot) {
  const { k, x, y, w, h } = place(shot); if (u < x || v < y || u >= x + w || v >= y + h) return;
  const i = (Math.floor((v - y) / k) * shot.width + Math.floor((u - x) / k)) * 4; return [...shot.data.subarray(i, i + 3)];
}

/** Between JPEG and PNG, with the Mac's own tool. */
async function turned(from: Uint8Array, was: string, to: string) {
  const file = `${process.env.TMPDIR ?? "/tmp/"}your-turn-${crypto.randomUUID()}`; await Bun.write(`${file}.${was}`, from);
  await Bun.$`sips -s format ${to === "jpg" ? "jpeg" : to} -s formatOptions 94 ${file}.${was} --out ${file}.${to}`.quiet();
  const out = await Bun.file(`${file}.${to}`).bytes(); await Bun.$`rm ${file}.${was} ${file}.${to}`.quiet();
  return out;
}

/** What the darkroom may do with the computer's screen. */
export type Screen = { own?: Own; poster?: PosterComputer; kit?: KitComputer; hang(own: Own): void; reopened(stage: string): void; drawn(): void };
export type Room = { room: true; me: string; kind: string; buffer: Buffer; jobs: Promise<void> };
type Job = { do: string; size?: number; text?: string; stages?: Record<string, Step[]> };
export const newRoom = (me: string, kind: string): Room => ({ room: true, me, kind, buffer: Buffer.alloc(0), jobs: Promise.resolve() });
const turns = new Map<string, number>(), sleep = (ms: number) => Bun.sleep(ms); // a new photo stops the hand
/** For how many ms everything is on its way on a line of this kind: "slow4" and "far1" (see `pass` in pretend.ts). */
export const late = (kind: string) => Number(kind.match(/^(?:slow|far)(\d)/)?.[1] ?? 0) * 1000;

export const darkroom = (screen: (me: string) => Screen | undefined) => {
  const tell = (ws: Bun.ServerWebSocket<Room>, words: object, body?: Uint8Array) => { const out = Buffer.concat([Buffer.from(`${JSON.stringify({ ...words, ...(body && { size: body.length }) })}\n`), body ?? Buffer.alloc(0)]), ms = late(ws.data.kind); if (ms) setTimeout(() => ws.send(out), ms); else ws.send(out); };
  async function work(ws: Bun.ServerWebSocket<Room>, job: Job, body: Uint8Array) {
    const { me, kind } = ws.data, at = screen(me); if (!at) return tell(ws, { no: "no screen" });
    if (kind === "cut") return ws.close(); // in the middle of the work
    if (at.kit) { // a lesson that is a list of screens (machine/office/office.py)
      await sleep(700); if (job.do === "save") return tell(ws, {}, await fileOf(at.kit.kit)); if (job.do === "hear") return tell(ws, {}, await soundOf(at.kit)); if (job.do === "own" && at.kit.kit.own!.kind === "voice" && (body.subarray(0, 4).toString() !== "RIFF" || body.length < 100_000)) return tell(ws, { no: "that is no recording" });
      if (job.do === "own") at.kit.own(); else at.kit.again(); at.drawn(); await sleep(700);
    } else if (at.poster) { // the lesson with the sail
      if (job.do === "save") { await sleep(500); return tell(ws, {}, await Bun.file(poster).bytes()); }
      if (job.do === "again") { await sleep(1500); at.poster.again(); at.drawn(); await sleep(700); } else for (let i = 1; i <= job.text!.length; i++) { at.poster.word(job.text!.slice(0, i)); at.drawn(); await sleep(90); }
    } else if (job.do === "open") {
      turns.set(me, (turns.get(me) ?? 0) + 1); if (kind === "fresh") { tell(ws, { fresh: true }); await sleep(3000); }
      const { data, width, height } = PNG.sync.read(Buffer.from(await turned(body, "jpg", "png"))); at.hang({ shot: { data, width, height }, open: false }); await sleep(900);
    } else if (job.do === "play") {
      const mine = turns.get(me); let [x, y] = [640, 360];
      for (const [stage, steps] of Object.entries(job.stages!)) {
        tell(ws, { stage });
        for (const [what, ...rest] of steps) {
          if (turns.get(me) !== mine) return tell(ws, { no: "over" });
          if (what === "wait") { await sleep(300 * Number(rest[0])); continue; } // three times as fast as the real one
          if (!["click", "drag", "move"].includes(what)) continue;
          for (let i = 0, spots = rest as number[]; i + 1 < spots.length; i += 2) for (let n = 1, [a, b] = [x, y]; n <= 12; n++) { x = Math.round(a + ((spots[i] - a) * n) / 12); y = Math.round(b + ((spots[i + 1] - b) * n) / 12); tell(ws, { hand: [x, y, Number(what === "drag" && i > 0)] }); await sleep(20); }
        }
        const own = at.own; if (!own) { at.reopened(stage); continue; } // the lesson's own photo
        if (stage === "first") at.hang({ shot: own.shot, open: false });
        if (stage === "open Levels") at.hang({ shot: own.shot, open: true });
        if (stage === "brighter") { const white = (steps[0][3] as number - 765) / (1269 - 765), lift = () => at.hang({ ...at.own!, white }); if (kind === "busy") setTimeout(lift, 4000); else lift(); } // "busy": GIMP still draws when the hand is long done
      }
    } else if (job.do === "save") {
      const own = at.own!; if (own.open) at.hang({ ...own, open: false });
      await sleep(500); return tell(ws, {}, await turned(PNG.sync.write(Object.assign(new PNG({ width: own.shot.width, height: own.shot.height }), { data: developed(own).data })), "png", "jpg"));
    }
    tell(ws, { ok: job.do });
  }
  return {
    message(ws: Bun.ServerWebSocket<Room>, message: string | Buffer) {
      const d = ws.data; d.buffer = Buffer.concat([d.buffer, Buffer.from(message as Buffer)]);
      for (;;) {
        const end = d.buffer.indexOf(10); if (end < 0) return;
        const job = JSON.parse(d.buffer.subarray(0, end).toString()) as Job, size = job.size ?? 0; if (d.buffer.length < end + 1 + size) return;
        const body = Buffer.from(d.buffer.subarray(end + 1, end + 1 + size)); d.buffer = d.buffer.subarray(end + 1 + size);
        d.jobs = d.jobs.then(() => work(ws, job, body)).catch((e: Error) => tell(ws, { no: e.message }));
      }
    },
  };
};
