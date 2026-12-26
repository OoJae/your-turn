import batchWorker from "@convex-dev/batch-worker/convex.config.js";
import batchedReplay from "@convex-dev/batched-replay/convex.config.js";
import presence from "@convex-dev/presence/convex.config.js";
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    DAYTONA_API_KEY: v.optional(v.string()),
    FIRECRAWL_API_KEY: v.optional(v.string()),
    SENTRY_DSN: v.optional(v.string()),
    // Only for building without credit: where dev/pretend.ts listens. The page then says "Pretend computer".
    PRETEND_SCREEN: v.optional(v.string()),
  },
});
app.use(rateLimiter);
app.use(batchWorker);
app.use(presence);
app.use(batchedReplay);
export default app;
