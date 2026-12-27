// Has the image built that several lessons share. Each lesson's own computer starts from it (dev/kit-computer.ts).
// Usage: bun dev/image.ts us office     A free build, about four minutes. It writes the image's name into spike/results/image-office-us.json
import { api, ARCH, imageHome, now, region, save, waitFor } from "../spike/daytona";

const kind = process.argv[3]; if (!/^[a-z]+$/.test(kind ?? "")) throw new Error("say which image, for example: office");
/** Some images begin like another one. The one for the lessons in GIMP is the poster's: the photo lesson's, and a few lines more. */
const PARTS: Record<string, string[]> = { gimp: ["spike/Dockerfile", "machine/poster/Dockerfile"], base: ["machine/office/Dockerfile", "machine/base/Dockerfile"] };
const parts = PARTS[kind] ?? [`machine/${kind}/Dockerfile`], dockerfile = (await Promise.all(parts.map((p) => Bun.file(`${import.meta.dir}/../${p}`).text()))).join("\n");
const name = `your-turn-desk-${kind}-${region}-${new Date().toISOString().slice(0, 16).replace(/\D/g, "")}`, from = now();
const op = await api("POST", "/images", { name, region_id: imageHome, cpu_arch: ARCH, dockerfile });
console.log(`building ${name} ...`);
const { bytes } = await waitFor(`/images/${op.id}`, "ready", 20 * 60_000);
await save(`image-${kind}-${region}`, { image: name, bytes, seconds: Math.round((now() - from) / 1000) });
console.log("ready");
