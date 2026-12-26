// The parts of the picture that belong to a friend: their hand, their ring, and the card with the link.
import { useMemo, type Ref } from "react";
import { encode } from "uqr";
import type { Hand } from "./together";
import { CARD } from "./words";

export const Paw = () => <svg viewBox="0 0 64 84"><path d="M22 6c4 0 7 3 7 7v23l3-1c3-1 6 0 7 3 3-2 7-1 8 2 4-1 8 1 8 6v14c0 9-6 15-15 15H29c-5 0-9-2-12-6L5 52c-2-3-1-7 2-8 3-2 6-1 8 1l1 1V13c0-4 2-7 6-7z" /><path className="cuff" d="M20 74h32v9H20z" /></svg>;
/** A hand of another colour than the teacher's, with a name on it. */
export const Mate = ({ hand, name }: { hand: Ref<HTMLDivElement>; name: string }) => <div className="hand mate" ref={hand} aria-hidden="true"><Paw /><b>{name}</b></div>;

/** A code for a phone's camera, and the same link in letters. */
export function Invite({ link, phone, copied }: { link: string; phone: boolean; copied: boolean }) {
  const { size, path } = useMemo(() => { const { size, data } = encode(link, { ecc: "M", border: 2 }); return { size, path: data.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join("") }; }, [link]);
  return (
    <section className="card pick invite" aria-label="A link for a friend">
      {!phone && <div className="slide"><svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label="The link, as a code for a phone’s camera" shapeRendering="crispEdges"><path d={path} /></svg><p>Point a phone at it</p></div>}
      <div><p>{CARD}</p><input readOnly value={link} aria-label="The link" onFocus={(e) => e.currentTarget.select()} /><p aria-live="polite">{copied ? "Copied. Send it to a friend, and stay here." : "They see all of it, also a photo of yours."}</p></div>
    </section>
  );
}
/** A ring that lands where somebody pressed. */
export const Here = ({ spot: { x, y } }: { spot: Hand }) => <i className="here" style={{ left: `${x / 12.8}%`, top: `${y / 7.2}%` }} aria-hidden="true" />;
