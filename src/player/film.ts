// The film: a list of exact screen changes, not a compressed video. What it draws is the same, dot for dot, as what the computer showed.
// It plays while it is still arriving, and unpacks only the next few pictures: all of them at once would fill a phone's memory.
import { download, file } from "../live/line";

type Picture = [at: number, x: number, y: number, w: number, h: number, from: number, length: number];
type Hand = [at: number, x: number, y: number, down: number];
type Keys = [from: number, to: number, names: string];
export type Stage = { name: string; seconds: number; pictures: Picture[]; hand: Hand[]; keys?: Keys[] };
type Plan = { width: number; height: number; lesson?: string; stages: Stage[] };

const AHEAD = 24; // pictures to have ready: about a second
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
function sheet(width: number, height: number) {
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  return { canvas, pen: canvas.getContext("2d", { willReadFrequently: true })! };
}

export class Film {
  readonly stages: Stage[]; readonly canvas: HTMLCanvasElement;
  /** Convex's name for this film and the saved computer that belongs to it. A new film gets a new one, so a page that is still open keeps its own computer. */
  readonly lesson: string;
  /** The film's last picture, which the live computer has to match. Missing while the film is still arriving. */
  last?: ImageData;
  /** Fails if the film can't be loaded to its end. */
  whole!: Promise<void>;
  private pen: CanvasRenderingContext2D; private data: Uint8Array<ArrayBuffer>; private here = 0; // how many bytes have arrived
  private pictures: { stage: number; is: Picture }[]; private first: number[] = [];
  private next = 0; // the first picture that isn't drawn yet. Below zero: something else was drawn on the canvas.
  private ready = new Map<number, ImageBitmap>(); private busy = new Set<number>();
  private starts: HTMLCanvasElement[] = []; // the screen as each stage begins, to go there at once

  private constructor({ width, height, stages, lesson = "old-photo" }: Plan) {
    this.stages = stages; this.lesson = lesson; ({ canvas: this.canvas, pen: this.pen } = sheet(width, height));
    this.pictures = stages.flatMap((s, stage) => { this.first.push(stages.slice(0, stage).reduce((n, x) => n + x.pictures.length, 0)); return s.pictures.map((is) => ({ stage, is })); });
    const [, , , , , from, length] = this.pictures.at(-1)!.is; this.data = new Uint8Array(from + length);
  }
  static async load(name: string) {
    const film = new Film(JSON.parse(await (await file(`${name}.json`)).text()));
    film.whole = Promise.all([film.arrive(`${name}.bin`), film.mark()]).then(() => {});
    return film;
  }
  private async arrive(url: string) {
    await download(url, (part) => { this.data.set(part, this.here); this.here += part.length; });
    if (this.here < this.data.length) throw new Error("the film is cut off");
  }
  /** Goes through the film once out of sight, and keeps the screen at the beginning of every stage and at the end. */
  private async mark() {
    const { canvas, pen } = sheet(this.canvas.width, this.canvas.height);
    for (const [i, { stage, is }] of this.pictures.entries()) {
      while (!this.arrived(i)) await wait(50);
      if (i === this.first[stage]) { const copy = sheet(canvas.width, canvas.height); copy.pen.drawImage(canvas, 0, 0); this.starts[stage] = copy.canvas; }
      const image = await this.unpack(i); pen.drawImage(image, is[1], is[2]); image.close();
    }
    this.last = pen.getImageData(0, 0, canvas.width, canvas.height);
  }
  private arrived(i: number) { const [, , , , , from, length] = this.pictures[i].is; return this.here >= from + length; }
  private unpack(i: number) {
    const [, , , , , from, length] = this.pictures[i].is;
    return createImageBitmap(new Blob([this.data.subarray(from, from + length)], { type: "image/webp" }), { colorSpaceConversion: "none" });
  }
  private prepare() {
    for (let i = Math.max(0, this.next); i < Math.min(this.next + AHEAD, this.pictures.length) && this.arrived(i); i++) {
      if (this.ready.has(i) || this.busy.has(i)) continue;
      this.busy.add(i);
      void this.unpack(i).then((image) => { if (i >= this.next && i < this.next + 2 * AHEAD) this.ready.set(i, image); else image.close(); }, () => {}).finally(() => this.busy.delete(i));
    }
  }

  /** Shows the screen as it was `at` seconds into a stage. False if the film hasn't arrived that far. */
  show(stage: number, at: number) {
    const due = (i: number) => !i || (i < this.pictures.length && (this.pictures[i].stage < stage || (this.pictures[i].stage === stage && this.pictures[i].is[0] <= at)));
    const back = this.next < 0 || (this.next > 0 && !due(this.next - 1)), far = this.next < this.first[stage - 1];
    if (back || far) {
      if (!this.starts[stage]) return false;
      this.pen.drawImage(this.starts[stage], 0, 0); this.next = this.first[stage];
      for (const [i, image] of this.ready) if (i < this.next || i >= this.next + AHEAD) { image.close(); this.ready.delete(i); }
    }
    this.prepare();
    for (; due(this.next); this.next++) {
      const image = this.ready.get(this.next), [, x, y] = this.pictures[this.next].is;
      if (!image) return false;
      this.pen.drawImage(image, x, y); image.close(); this.ready.delete(this.next);
    }
    return true;
  }
  /** Forget what was drawn. Needed after something else used the canvas. */
  rewind() { this.next = -1; }

  hand(stage: number, at: number): { x: number; y: number; down: boolean } | undefined {
    for (let s = stage; s >= 0; s--) {
      const path = this.stages[s].hand;
      let i = s === stage ? path.findIndex((h) => h[0] > at) : path.length;
      if (i < 0) i = path.length;
      if (!i) continue;
      const a = path[i - 1], b = s === stage ? path[i] : undefined;
      const k = b && b[0] - a[0] < 0.2 ? (at - a[0]) / (b[0] - a[0]) : 0;
      return { x: a[1] + ((b?.[1] ?? a[1]) - a[1]) * k, y: a[2] + ((b?.[2] ?? a[2]) - a[2]) * k, down: !!a[3] };
    }
  }
  /** The keys the teacher is pressing, for example "shift+m". */
  keys(stage: number, at: number) { return this.stages[stage].keys?.findLast(([from, to]) => from <= at && at < to)?.[2]; }
}
