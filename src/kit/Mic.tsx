// The visitor's own voice, for the lesson that takes the hiss out of a recording. It stays in this page until they send it, and then it goes only to their own cloud computer.
import { useEffect, useRef, useState } from "react";
import type { Kit } from "../../lessons/kit";

const RATE = 22_050, LONG = 8, QUIET = 2, LEAST = 1.8; // samples a second, plenty for a voice and half as long on the way, how long we record, how long of it nobody speaks, and how short a recording may be. In seconds
type State = "idle" | "asks" | "quiet" | "speak" | "reads" | "ready";
const NO = { mic: "This page can’t use a microphone here. A recording that you have works, too.", file: "This isn’t a recording that your browser can read. Try an MP3, or an M4A.", short: "That was too short. It takes about two seconds at least." };

/** One channel, 16 bits, as loud as it may be, and no longer than `longest` seconds. */
export async function wav(from: Blob, longest: number): Promise<{ body: Uint8Array<ArrayBuffer>; seconds: number }> {
  const context = new AudioContext(), all = await context.decodeAudioData(await from.arrayBuffer()).finally(() => void context.close()), seconds = Math.min(longest, all.duration), n = Math.floor(seconds * RATE);
  const off = new OfflineAudioContext(1, Math.max(1, n), RATE), source = off.createBufferSource(); source.buffer = all; source.connect(off.destination); source.start();
  const sound = (await off.startRendering()).getChannelData(0), top = sound.reduce((m, v) => Math.max(m, Math.abs(v)), 0), k = top > 0.004 ? 0.8 / top : 1;
  const body = new Uint8Array(44 + n * 2), b = new DataView(body.buffer), put = (at: number, s: string) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
  put(0, "RIFF"); b.setUint32(4, 36 + n * 2, true); put(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, RATE, true); b.setUint32(28, RATE * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); put(36, "data"); b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sound[i] * k)) * 32767, true);
  return { body, seconds };
}

export function Mic({ own, set }: { own: NonNullable<Kit["own"]>; set(body?: Uint8Array<ArrayBuffer>): void }) {
  const [state, setState] = useState<State>("idle"), [no, setNo] = useState(""), [seconds, setSeconds] = useState(0), bar = useRef<HTMLElement>(null), files = useRef<HTMLInputElement>(null), end = useRef<() => void>(undefined), here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; end.current?.(); }; }, []);
  const read = async (from: Blob, wrong: string) => {
    setState("reads"); const it = await wav(from, own.longest).catch(() => undefined); if (!here.current) return;
    if (!it || it.seconds < LEAST) { setNo(it ? NO.short : wrong); setState("idle"); return set(undefined); }
    setNo(""); setSeconds(it.seconds); setState("ready"); set(it.body);
  };
  const record = async () => {
    setNo(""); set(undefined); setState("asks");
    let stream: MediaStream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { if (here.current) { setNo(NO.mic); setState("idle"); } return; } // the browser would take the hiss out by itself
    const context = new AudioContext(), meter = context.createAnalyser(), wave = new Float32Array(meter.fftSize), tape = new MediaRecorder(stream), parts: Blob[] = []; context.createMediaStreamSource(stream).connect(meter);
    let over = false; const close = end.current = () => { if (over) return; over = true; if (tape.state !== "inactive") tape.stop(); for (const t of stream.getTracks()) t.stop(); void context.close(); }; if (!here.current) return close();
    tape.ondataavailable = (e) => parts.push(e.data); tape.onstop = () => { if (here.current) void read(new Blob(parts, { type: tape.mimeType }), NO.mic); };
    const from = performance.now(); tape.start(); setState("quiet");
    const look = () => {
      if (over) return; const t = (performance.now() - from) / 1000; if (t > LONG) return close();
      if (t > QUIET) setState("speak"); meter.getFloatTimeDomainData(wave); const loud = Math.min(1, Math.sqrt(wave.reduce((s, v) => s + v * v, 0) / wave.length) * 6);
      if (bar.current) { bar.current.style.setProperty("--loud", loud.toFixed(3)); bar.current.style.setProperty("--done", (t / LONG).toFixed(3)); } requestAnimationFrame(look);
    }; look();
  };
  const runs = state === "quiet" || state === "speak";
  return (
    <div className={`slide word mic ${state}`} role="group" aria-label={own.title}>
      <p className="now" aria-live="polite">{no || { idle: own.example, asks: "Your browser asks whether this page may listen.", quiet: "Shh. Let the room hiss.", speak: "Now you. Say something!", reads: "One moment…", ready: `Got it. ${Math.round(seconds)} seconds.` }[state]}</p>
      <i ref={bar} className="reel-bar" aria-hidden="true"><b /><b /></i>
      <p>{runs ? <button type="button" onClick={() => end.current?.()}>That’s enough</button> : <>
        <button type="button" className="record" disabled={state === "asks" || state === "reads"} onClick={() => void record()}>{state === "ready" ? "Record again" : "Record"}</button>
        <button type="button" className="quiet" onClick={() => files.current?.click()}>I have a recording</button></>}</p>
      <input ref={files} type="file" accept="audio/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void read(f, NO.file); }} />
    </div>
  );
}
