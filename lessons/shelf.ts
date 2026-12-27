// Every lesson, in the order of the shelf. Whatever has to know them all reads this one list: the pages, Convex, the voice, and what puts them online.
import type { Kit } from "./kit";
import { stepOf } from "./kit";
import { BIRTHDAY } from "./birthday";
import { NAME_CARDS } from "./cards";
import { CONTENTS_PAGE } from "./contents";
import { HISS } from "./hiss";
import { MONEY } from "./money";
import { PICTURE } from "./picture";
import { SECRET } from "./secret";
import { SIGN } from "./sign";
import { SLIDES } from "./slides";

export const KITS: Kit[] = [PICTURE, BIRTHDAY, SECRET, SIGN, CONTENTS_PAGE, NAME_CARDS, MONEY, SLIDES, HISS];
export const kitOf = (step: string) => KITS.find((k) => step === k.id || step.startsWith(`${k.id}:`));

/** `page`: its address. `film`: what its film and its saved computer are called. `kind`: how its notes in spike/results are named. */
export type Listed = { id: string; page: string; film: string; kind: string; title: string; short: string; program: string };
export const SHELF: Listed[] = [
  { id: "photo", page: "", film: "old-photo", kind: "", title: "Bring back an old photo", short: "an old photo", program: "GIMP" },
  { id: "list", page: "list", film: "guest-list", kind: "-list", title: "Sort a list without wrecking it", short: "a list that falls apart", program: "Calc" },
  { id: "poster", page: "poster", film: "sail-poster", kind: "-poster", title: "Put a word behind a sail", short: "a word behind a sail", program: "GIMP" },
  ...KITS.map((k): Listed => ({ id: k.id, page: k.id, film: k.id, kind: `-${k.id}`, title: k.title, short: k.short, program: k.program })),
];
/** The lesson after this one. After the last comes the first. */
export const after = (id: string) => { const { page, short } = SHELF[(SHELF.findIndex((l) => l.id === id) + 1) % SHELF.length]; return { href: `/${page}`, name: short }; };

/** Everything that a page may count or be stuck at in the lessons made of screens: "picture" for whoever finished it, "picture:flow" for a screen. Convex takes no other. */
export const STEPS = new Set(KITS.flatMap((k) => [k.id, ...Object.keys(k.scenes).map((s) => stepOf(k.id, s))]));
/** And what the first three count: the colour that a click gave to the old photo, a photo that somebody brought themselves, the button they pressed first above the guest list, and one more boat in the fleet. */
export const COUNTED = new Set(["pink", "white", "green", "other", "photo", "together", "apart", "poster", ...STEPS]);
/** What Firecrawl looks up for them. A lesson's name comes first, so that no two lines share one. */
export const MANUALS = Object.fromEntries(KITS.flatMap((k) => Object.entries(k.manual).map(([line, what]) => [stepOf(k.id, line), what] as const)));
