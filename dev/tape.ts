// Makes Grandma Rose's old tape for the lesson in Audacity: an AI voice, and all the hiss that a cheap recorder adds. Once and for all, for about a tenth of a cent of the free credit.
// Usage: bun dev/tape.ts     Needs ASSEMBLYAI_API_KEY in .env.local. It writes machine/hiss/tape.wav
import { assembly, trimmed } from "./voice";

const VOICE = "aai-charlotte", IN = 24_000, OUT = 22_050, QUIET = 2.4, TAIL = 0.7; // the voice's samples a second, the tape's, and how long nobody speaks before and after
/** With the pauses in between, in seconds. */
const SAYS: [string, number][] = [["Hello? Is it running?", 0.7], ["Good. This is Grandma Rose.", 0.6], ["The secret in my walnut cake was never ketchup. I only told people that.", 0.6], ["What’s really in it, is…", 0]];

const parts: number[] = []; const push = (seconds: number) => { for (let i = 0; i < seconds * IN; i++) parts.push(0); };
push(QUIET);
for (const [text, pause] of SAYS) { const { pcm } = trimmed({ ...(await assembly(text, VOICE, process.env.ASSEMBLYAI_API_KEY!)) }); for (let i = 0; i + 1 < pcm.length; i += 2) parts.push(pcm.readInt16LE(i) / 32768); push(pause); }
push(TAIL);
const top = parts.reduce((m, v) => Math.max(m, Math.abs(v)), 0), n = Math.floor((parts.length / IN) * OUT), wav = Buffer.alloc(44 + n * 2);
wav.write("RIFF", 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(OUT, 24); wav.writeUInt32LE(OUT * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(n * 2, 40);
let seed = 1979, slow = 0; const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }, bell = () => Math.sqrt(-2 * Math.log(random() + 1e-12)) * Math.cos(2 * Math.PI * random()); // the same tape each time
for (let i = 0; i < n; i++) {
  const at = (i / OUT) * IN, k = Math.floor(at), voice = (parts[k] ?? 0) * (1 - at + k) + (parts[k + 1] ?? 0) * (at - k), white = bell();
  slow += (white - slow) * 0.25; const hiss = 0.017 * white + 0.02 * slow + 0.006 * Math.sin((2 * Math.PI * 50 * i) / OUT); // hiss, a duller hiss, and the hum of a power line
  wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, (voice / top) * 0.62 + hiss)) * 32767), 44 + i * 2);
}
await Bun.write(`${import.meta.dir}/../machine/hiss/tape.wav`, wav); console.log(`${(n / OUT).toFixed(1)} seconds, ${(wav.length / 1024).toFixed(0)} KB`);
