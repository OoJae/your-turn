// The friend's hand on the visitor's screen. Several moves travel together, and the visitor's page plays them back as they were made.
import { exposeApi } from "@convex-dev/batched-replay";
import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { behind } from "./friends";
import { mayPoint } from "./visits";

export const { append, latest, history } = exposeApi(components.batchedReplay, {
  value: v.object({ x: v.number(), y: v.number(), k: v.number() }), // k: it 0 moves, 1 presses, 2 lets go
  retentionMs: 10 * 60_000,
  authorizeRead: async (ctx: QueryCtx, { room }) => { if (!(await behind(ctx, room))) throw new ConvexError("gone"); },
  authorizeWrite: async (ctx: MutationCtx, { room, stream }) => {
    const t = await behind(ctx, room);
    if (t?.state !== "ready" || !stream || t.friend?.me !== stream) throw new ConvexError("gone");
    if (!(await mayPoint(ctx, t._id))) throw new ConvexError("too much");
    return stream;
  },
});
