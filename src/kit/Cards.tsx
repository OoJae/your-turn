// What lies on the picture in the lessons of the shelf: the visitor's own words, and the button that hands out their file.
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { MONTHS, type Kit } from "../../lessons/kit";
import { phone } from "../player/excuses";
import { Mic } from "./Mic";
import { clean, WIPED_WITH } from "./words";

/** `ready`: whether there is something to send. */
export function Own({ put, last, own, ready }: { put: (words: string, sound?: Uint8Array<ArrayBuffer>) => void; last: string; own: NonNullable<Kit["own"]>; ready(is: boolean): void }) {
  const [words, setWords] = useState(last || (own.kind === "day" ? own.example : "")), [sound, setSound] = useState<Uint8Array<ArrayBuffer>>(), send = (e: FormEvent) => { e.preventDefault(); if (own.kind === "voice") { if (sound) put(own.title, sound); } else if (words.trim()) put(words.trim()); };
  useEffect(() => ready(own.kind !== "voice" || !!sound), [own, sound, ready]);
  return (
    <form id="own" className="card pick" onSubmit={send} aria-label={own.ask}>
      {own.kind === "day" ? <Day value={words} set={setWords} title={own.title} /> : own.kind === "sign" ? <Pad value={words} set={setWords} own={own} /> : own.kind === "voice" ? <Mic own={own} set={setSound} /> : <div className="slide word"><label><span>{own.title}</span><input value={words} onChange={(e) => setWords(clean(e.target.value, own.longest))} placeholder={own.example} autoFocus autoComplete="off" spellCheck={false} enterKeyHint="done" /></label></div>}
      <p>{WIPED_WITH}</p>
    </form>
  );
}

/** A day of the year. Phones bring their own wheels for it. */
function Day({ value, set, title }: { value: string; set(v: string): void; title: string }) {
  const [day, month] = value.split(" "), long = (m: string) => new Date(2028, MONTHS.indexOf(m) + 1, 0).getDate(); // a leap year
  return (
    <div className="slide word day" role="group" aria-label={title}>
      <label><span>Day</span><select aria-label="Day" value={day} onChange={(e) => set(`${e.target.value} ${month}`)}>{Array.from({ length: long(month) }, (_, i) => <option key={i}>{i + 1}</option>)}</select></label>
      <label><span>Month</span><select aria-label="Month" value={month} onChange={(e) => set(`${Math.min(Number(day), long(e.target.value))} ${e.target.value}`)}>{MONTHS.map((m) => <option key={m}>{m}</option>)}</select></label>
    </div>
  );
}
/** A yellow note to sign on. The way of the pen goes to the computer, no picture: from corner to corner, in dots of a note that is 600 wide. */
function Pad({ value, set, own }: { value: string; set(v: string): void; own: NonNullable<Kit["own"]> }) {
  const pen = useRef(false), pad = useRef<SVGSVGElement>(null), at = (e: PointerEvent) => { const b = pad.current!.getBoundingClientRect(), k = 600 / b.width; return [Math.round((e.clientX - b.left) * k), Math.round((e.clientY - b.top) * k)]; };
  const down = (e: PointerEvent) => { e.preventDefault(); pad.current!.setPointerCapture(e.pointerId); pen.current = true; const [x, y] = at(e); if (value.length < own.longest) set(`${value && `${value};`}${x},${y} ${x + 1},${y}`); };
  const move = (e: PointerEvent) => { if (!pen.current || value.length >= own.longest) return; const [x, y] = at(e), [a, b] = value.slice(value.lastIndexOf(" ") + 1).split(",").map(Number); if (Math.hypot(x - a, y - b) > 5) set(`${value} ${x},${y}`); };
  return (
    <div className="slide word pad">
      <svg ref={pad} viewBox="0 0 600 240" role="img" aria-label={own.title} onPointerDown={down} onPointerMove={move} onPointerUp={() => (pen.current = false)} onPointerCancel={() => (pen.current = false)}>
        <path className="line" d="M40 196h520" />{value.split(";").filter(Boolean).map((s, i) => <polyline key={i} points={s} />)}
      </svg>
      <p>{value ? <button type="button" onClick={() => set("")}>Wipe it</button> : <button type="button" onClick={() => set(own.example)}>Scribble for me</button>}</p>
    </div>
  );
}
/** The visitor's file, as the program saved it. It lives only in this page. */
export type Made = { url: string; file: File };
export const made = (body: Uint8Array<ArrayBuffer>, { file: name, type }: NonNullable<Kit["keep"]>): Made => { const file = new File([body], name, { type }); return { file, url: URL.createObjectURL(file) }; };
/** A phone offers its own way to keep it, because its owner wouldn't find it among the downloads. */
export function Keep({ file: { url, file }, words, quiet = "" }: { file: Made; words: string; quiet?: "quiet" | "" }) {
  if (phone && navigator.canShare?.({ files: [file] })) return <button className={quiet} onClick={() => void navigator.share({ files: [file] }).catch(() => {})}>{words}</button>;
  return <a className={`button ${quiet}`} href={url} download={file.name}>{words}</a>;
}
export const useForget = (file?: Made) => useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
