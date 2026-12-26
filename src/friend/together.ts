// What passes between a visitor and the friend who helps them. All of it goes through Convex (convex/friends.ts, convex/hand.ts).
import { Player, Sender } from "@convex-dev/batched-replay";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import { convex, desk } from "../live/desk";

/** Where the friend's hand is on the computer's screen. `k`: it 0 moves, 1 presses, 2 lets go. */
export type Hand = { x: number; y: number; k: number };
/** The friend as the visitor's page sees them. `at`: when they last said something. `lent`: they may click. */
export type Friend = NonNullable<FunctionReturnType<typeof api.friends.friend>>;
/** The visitor's computer as the friend's page sees it. Null: it is gone. */
export type Room = FunctionReturnType<typeof api.friends.look>;

const FLUSH = 350, OFTEN = 50; // ms: how long moves are collected before they travel, and how close together two of them may be. Every trip counts on Convex's free plan
export const together = !!convex, linkTo = (code: string) => `${location.origin}/friend#with=${code}`;
const warn = (e: Error) => console.warn(e.message);

/** The visitor asks a friend in. Says whether the door is open. */
export const invite = async (code: string) => !!desk.me && !!(await convex!.mutation(api.friends.invite, { ...desk.me, code }).catch(warn));
/** Tells the news about the friend until it is stopped. */
export const meet = (changed: (f: Friend | null) => void) => (desk.me ? convex!.onUpdate(api.friends.friend, desk.me, (f) => { desk.news++; changed(f); }, warn) : () => {});
export const lend = (on: boolean) => void (desk.me && convex!.mutation(api.friends.lend, { ...desk.me, on }).catch(warn));
/** Plays the friend's hand as it moved, a little late. `at` hears where it is, and `did` of every move and press, in their order. */
export function follow(code: string, me: string, at: (h: Hand) => void, did: (h: Hand) => void) {
  const player = new Player<Hand>({ interpolate: (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, k: 0 }), onSample: (_, h) => did(h) });
  const stop = convex!.onUpdate(api.hand.latest, { room: code, stream: me, count: 3 }, (batches) => player.ingest(me, batches), warn);
  const id = setInterval(() => { player.tick(); const h = player.value(me); if (h) at(h); }, 33); // not once per picture: this page may be in the background while its visitor writes to their friend
  return () => { clearInterval(id); stop(); };
}

/** The friend's side. */
export function visit(code: string, me: string) {
  const guest = { code, me };
  return {
    look: (changed: (r: Room) => void) => convex!.onUpdate(api.friends.look, guest, changed, warn),
    /** Comes in, or says that they are still there. `bye` is the word with which they leave. Nothing comes back if the line is down, or while there is no computer. */
    come: () => convex!.mutation(api.friends.come, guest).catch(warn),
    say: (name: string, says: string) => void convex!.mutation(api.friends.say, { ...guest, name, says }).catch(warn),
    hand: () => new Sender<Hand>({ flushMs: FLUSH, sampleMs: OFTEN, send: (batch) => convex!.mutation(api.hand.append, { room: code, stream: me, ...batch }), onError: (e) => warn(e as Error) }),
  };
}
