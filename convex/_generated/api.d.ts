/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admission from "../admission.js";
import type * as answers from "../answers.js";
import type * as budget from "../budget.js";
import type * as claim from "../claim.js";
import type * as crons from "../crons.js";
import type * as daytona from "../daytona.js";
import type * as firecrawl from "../firecrawl.js";
import type * as friends from "../friends.js";
import type * as hand from "../hand.js";
import type * as http from "../http.js";
import type * as inside from "../inside.js";
import type * as sentry from "../sentry.js";
import type * as visits from "../visits.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admission: typeof admission;
  answers: typeof answers;
  budget: typeof budget;
  claim: typeof claim;
  crons: typeof crons;
  daytona: typeof daytona;
  firecrawl: typeof firecrawl;
  friends: typeof friends;
  hand: typeof hand;
  http: typeof http;
  inside: typeof inside;
  sentry: typeof sentry;
  visits: typeof visits;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  batchWorker: import("@convex-dev/batch-worker/_generated/component.js").ComponentApi<"batchWorker">;
  presence: import("@convex-dev/presence/_generated/component.js").ComponentApi<"presence">;
  batchedReplay: import("@convex-dev/batched-replay/_generated/component.js").ComponentApi<"batchedReplay">;
};
