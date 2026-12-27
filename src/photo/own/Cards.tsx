// What the visitor sees of their own photo while GIMP isn't in sight: choosing one, on its way, and before and after.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { Photo, Saved } from "./photo";

const n = (x: number) => x.toLocaleString("en");
/** Free photos for people without an old one at hand. */
export const SAMPLES: { name: string; file: string; about: string }[] = [];

export function Pick({ take, open, count }: { take: (file: Blob, name: string) => void; open: () => void; count: number }) {
  const files = useRef<HTMLInputElement>(null), [over, setOver] = useState(false);
  useEffect(() => { // a photo that misses the card would otherwise open in place of this page, and the computer would be gone
    const drag = (e: DragEvent) => { e.preventDefault(); setOver(e.type === "dragover"); }, drop = (e: DragEvent) => { drag(e); const f = e.dataTransfer?.files[0]; if (f) take(f, f.name); };
    addEventListener("dragover", drag); addEventListener("dragleave", drag); addEventListener("drop", drop);
    return () => { removeEventListener("dragover", drag); removeEventListener("dragleave", drag); removeEventListener("drop", drop); };
  }, [take]);
  const sample = async ({ file, name }: (typeof SAMPLES)[number]) => { const r = await fetch(file); take(await r.blob(), name); };
  return (
    <section className="card pick" aria-label="A photo of your own">
      <div className={`slide yours${over ? " over" : ""}`}><div>
        <button onClick={() => { open(); files.current!.click(); }}>Choose a photo</button>
        <input ref={files} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) take(f, f.name); }} />
        <small>or drop it here</small>
      </div><p>One that has gone pink, yellow or blue</p></div>
      {SAMPLES.length > 0 && <div className="samples"><p>No old photo at hand? Take one of these.</p>{SAMPLES.map((s) => <button key={s.file} className="slide" onClick={() => void sample(s)} aria-label={s.about}><img src={s.file} alt="" /></button>)}</div>}
      <p>It goes straight to your cloud computer, and is wiped with it.{count > 0 && ` ${count === 1 ? "One photo was" : `${n(count)} photos were`} brought back here so far.`}</p>
    </section>
  );
}
/** A darkroom with its red light on. The picture comes up slowly. */
export const Sending = ({ photo }: { photo?: Photo }) => <div className="card sending">{photo && <img src={photo.url} alt="Your photo, as it was" />}</div>;

/** The photo before and after, one over the other. The line between them follows the finger. */
export function Compare({ saved }: { saved: Saved }) {
  const [at, setAt] = useState(100), touched = useRef(false);
  useEffect(() => { // at first the line wipes across by itself
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setAt(50);
    let id = 0; const from = performance.now() + 500;
    const step = (now: number) => { const k = Math.min(1, Math.max(0, (now - from) / 1600)); if (touched.current) return; setAt(100 - 65 * k * k * (3 - 2 * k)); if (k < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [saved.after]);
  const slide = (e: PointerEvent<HTMLDivElement>) => { if (!e.buttons) return; touched.current = true; const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))); };
  return (
    <figure className="card compare">
      <div style={{ aspectRatio: `${saved.wide} / ${saved.high}`, "--shape": saved.wide / saved.high, "--at": `${at}%` } as CSSProperties} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); slide(e); }} onPointerMove={slide}>
        <img src={saved.before} alt="Your photo before" draggable={false} /><img className="after" src={saved.after} alt="Your photo after" draggable={false} />
        <input type="range" min="0" max="100" value={at} aria-label="Before and after" onChange={(e) => { touched.current = true; setAt(Number(e.target.value)); }} /><i aria-hidden="true" />
        <b hidden={at < 22}>Before</b><b hidden={at > 80}>After</b>
      </div>
    </figure>
  );
}

/** Hands the photo over. A phone offers its own way, because its owner looks for pictures among the photos, not among the files. */
export function Keep({ saved: { full, gimp, link, name }, making, phone, quiet = "" }: { saved: Saved; making?: boolean; phone: boolean; quiet?: "quiet" | "" }) {
  const file = new File([full ?? gimp], name, { type: "image/jpeg" }), share = phone && !!navigator.canShare?.({ files: [file] });
  if (making) return <button className={quiet} disabled>Making it full size…</button>;
  if (share) return <button className={quiet} onClick={() => void navigator.share({ files: [file] }).catch(() => {})}>Keep my photo</button>;
  return <a className={`button ${quiet}`} href={link} download={name}>Download my photo</a>;
}
/** Which size it is, and who made it. Whoever gave more than they get back is told. */
export function size({ full, wide, high, of }: Saved) {
  const is = `${n(wide)} × ${n(high)} dots`;
  if (wide * high < of.wide * of.high) return `${is}, as large as this page can make it. Your file has ${n(of.wide)} × ${n(of.high)}.`;
  return full ? `${is}. Your browser gave your own file the colours that GIMP made.` : `${is}, just as GIMP saved it.`;
}
