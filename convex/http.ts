import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

const http = httpRouter();
/** A closing page can only send a beacon, not call a mutation. It gives the visitor's computer back at once, or says that a friend has gone. */
http.route({ path: "/leave", method: "POST", handler: httpAction(async (ctx, request) => {
  const { turn, browser, bye } = (await request.json().catch(() => null)) ?? {};
  if (typeof turn === "string" && typeof browser === "string") await ctx.runMutation(internal.inside.gone, { turn, browser });
  if (typeof bye === "string") await ctx.runMutation(internal.friends.gone, { bye });
  return new Response(null, { status: 204 });
}) });
export default http;
