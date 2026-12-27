// The sentences that only the demo video says, in the teacher's own voice. Usage: bun video/voice.ts   (about 1 cent of AssemblyAI's free credit; it asks only for what is new)
import { mkdir } from "node:fs/promises";
import { assembly, trimmed } from "../dev/voice";

export const EXTRA = {
  wasnt: "That was a video. And then it wasn’t.",
  tookOver: "The moment it stopped, a real computer in the cloud took over, started just for you.",
  title: "This is Your Turn. How-to videos you can click inside.",
  wrong: "Click the wrong thing, and it really goes wrong.",
  back: "Hold one button, and everything runs backwards. My work too.",
  list: "Another lesson sorts a guest list. One of these two buttons ruins the party.",
  sail: "The third one puts a word behind a sail. Any word you like.",
  friend: "Stuck? Send a friend the link. They point at your screen from their phone, with a hand of their own.",
  daytona: "Daytona gives every visitor a computer of their own.",
  convex: "Convex knows whose it is, how long it’s theirs, and what it costs.",
  assembly: "AssemblyAI is my voice.",
  firecrawl: "Firecrawl finds the line in the real manual.",
  sentry: "And Sentry hears where people get stuck.",
  click: "So next time a video tells you to click, click.",
  free: "It’s free, and there’s nothing to install.",
};
const DIR = `${import.meta.dir}/cut/assets/voice`, BOOK = `${DIR}/extra.json`, RATE = 24_000;
if (import.meta.main) {
  const key = process.env.ASSEMBLYAI_API_KEY ?? "", voice = (await Bun.file(`${import.meta.dir}/../src/voice/teacher.json`).json()).voice as string;
  if (!key) { console.error("There is no ASSEMBLYAI_API_KEY in .env.local."); process.exit(1); }
  await mkdir(DIR, { recursive: true });
  const book: Record<string, { text: string; ms: number; words: number[] }> = await Bun.file(BOOK).json().catch(() => ({})); let characters = 0;
  for (const [name, text] of Object.entries(EXTRA)) {
    if (book[name]?.text === text) continue;
    const got = await assembly(text, voice, key), { pcm, words } = trimmed(got); characters += got.characters;
    const p = Bun.spawn(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "s16le", "-ar", `${RATE}`, "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "96k", "-map_metadata", "-1", `${DIR}/${name}.mp3`], { stdin: pcm });
    if (await p.exited) throw new Error("ffmpeg refused");
    book[name] = { text, ms: Math.round(pcm.length / 2 / (RATE / 1000)), words }; await Bun.write(BOOK, `${JSON.stringify(book, null, 1)}\n`);
    console.log(`${name.padEnd(10)} ${(book[name].ms / 1000).toFixed(2)} s   ${text}`); await new Promise((r) => setTimeout(r, 1300));
  }
  console.log(`${characters} characters, ${(characters * 0.0015).toFixed(1)} cents of the free credit.`); process.exit();
}
