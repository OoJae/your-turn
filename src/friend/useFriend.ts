// The visitor's side of having a friend in: the link, who came, and their hand on the picture.
import { useCallback, useEffect, useRef, useState } from "react";
import { type Friend, follow, type Hand, invite, lend, linkTo, meet, together } from "./together";
import { CLOSED, NOBODY } from "./words";

const WAITS = 120_000, READ = 9000, SHOWN = 2600; // ms: how long a visitor counts as busy after asking a friend in, how long their words stay, and how long a ring

/** `turn`: whose computer it is. `plea`: what the message says that carries the link. `on`: the visitor is in it. `did`: the friend pressed, moved or let go, and may. `points`: they showed a place. */
export function useFriend({ turn, on, phone, plea, did, points }: { turn?: string; on: boolean; phone: boolean; plea: string; did: (h: Hand) => void; points: (h: Hand) => void }) {
  const [code, setCode] = useState(""), [card, setCard] = useState(false), [friend, setFriend] = useState<Friend | null>(null), [says, setSays] = useState(""), [shut, setShut] = useState(""), [copied, setCopied] = useState(false), [spot, setSpot] = useState<Hand & { n: number }>();
  const hand = useRef<HTMLDivElement>(null), asked = useRef(-Infinity), calls = useRef({ did, points }), lent = useRef(false), met = useRef("");
  calls.current = { did, points }; lent.current = !!friend?.lent;
  const me = friend?.me, name = friend?.name || NOBODY;
  useEffect(() => { setCode(""); setCard(false); setShut(""); setCopied(false); asked.current = -Infinity; }, [turn]); // another computer, another door
  useEffect(() => {
    if (!code || !on) return;
    const stop = meet((f) => { setFriend(f); if (f) { met.current = f.name || met.current || NOBODY; setCard(false); } });
    return () => { stop(); setFriend(null); };
  }, [code, on]);
  useEffect(() => {
    if (!code || !me) return;
    return follow(code, me, ({ x, y }) => { const s = hand.current?.style; if (s) { s.left = `${x / 12.8}%`; s.top = `${y / 7.2}%`; s.opacity = "1"; } }, (h) => {
      if (lent.current) calls.current.did(h);
      if (h.k === 1) { calls.current.points(h); setSpot((s) => ({ ...h, n: (s?.n ?? 0) + 1 })); }
    });
  }, [code, me]);
  useEffect(() => { if (!spot) return; const id = setTimeout(() => setSpot(undefined), SHOWN); return () => clearTimeout(id); }, [spot]);
  const at = friend?.at; useEffect(() => { setSays(friend?.says ?? ""); const id = setTimeout(() => setSays(""), READ); return () => clearTimeout(id); }, [at]);

  /** Makes a link, and hands it to the phone's own way of sending things. A computer shows it. */
  const ask = useCallback(() => {
    const mine = code || crypto.randomUUID(); asked.current = performance.now();
    if (!code) { setCode(mine); void invite(mine).then((open) => { if (!open) { setCode(""); setCard(false); setShut(CLOSED); } }); }
    if (phone && navigator.share) void navigator.share({ title: "Your Turn", text: plea, url: linkTo(mine) }).catch((e: Error) => { if (e.name !== "AbortError") setCard(true); });
    else setCard(true);
  }, [code, phone, plea]);
  const copy = () => { asked.current = performance.now(); void navigator.clipboard?.writeText(linkTo(code)).then(() => setCopied(true), () => document.querySelector<HTMLInputElement>(".invite input")?.select()); };
  return {
    copied, copy, can: together && !shut, link: code && linkTo(code), card: card && !!code, friend, name, says, shut, spot, hand, ask, close: () => setCard(false), met: () => met.current || undefined, forget: () => { met.current = ""; },
    lend: (is: boolean) => { lent.current = is; setFriend((f) => f && { ...f, lent: is }); lend(is); }, // taken back at once, whatever the line does
    /** Waiting for a friend is no reason to lose the computer. */
    waits: () => performance.now() - asked.current < WAITS && !me,
  };
}
