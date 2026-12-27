import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/** What a click did to the lesson's photo. The others: "photo": somebody brought back a photo of their own, which we never see. "together", "apart": what they pressed first in the lesson with the list. "poster": they finished the one with the sail. */
export const colour = v.union(v.literal("pink"), v.literal("white"), v.literal("green"), v.literal("other"), v.literal("photo"), v.literal("together"), v.literal("apart"), v.literal("poster"));
/** What a page says about its own turn. It stands here, because the files that need it import each other. */
export const whose = { turn: v.id("turns"), browser: v.string() };
export const potName = v.union(v.literal("everyone"), v.literal("contest"));

export default defineSchema({
  // Each lesson has one saved computer, frozen at the second the teacher stops.
  lessons: defineTable({ slug: v.string(), title: v.string(), snapshot: v.string() }).index("by_slug", ["slug"]),

  // One visitor's turn: waiting in line, then with a computer of their own, then over.
  turns: defineTable({
    browser: v.string(),
    lesson: v.id("lessons"),
    contest: v.boolean(), // came through the link we gave the contest
    state: v.union(v.literal("line"), v.literal("asked"), v.literal("starting"), v.literal("ready"), v.literal("over")),
    changedAt: v.number(),
    tries: v.number(), // computers used so far, three at most
    counted: v.optional(v.boolean()), // whether it is one of the browser's turns for the day
    pot: v.optional(potName),
    held: v.number(), // micro-dollars set aside for the computer that is running
    heldAt: v.optional(v.number()),
    startedAt: v.optional(v.number()),
    readyAt: v.optional(v.number()),
    endsAt: v.optional(v.number()),
    daytona: v.optional(v.string()),
    address: v.optional(v.string()),
    number: v.optional(v.number()),
    why: v.optional(v.string()),
    stuck: v.optional(v.array(v.string())), // the steps at which they asked for help
    // A friend who helps (friends.ts): the secret in their link, who came, and whether they may click. All of it goes when the computer does.
    code: v.optional(v.string()),
    friend: v.optional(v.object({ me: v.string(), room: v.string() })),
    lent: v.optional(v.boolean()),
  }).index("by_state", ["state", "contest"]).index("by_browser", ["browser"]).index("by_code", ["code"]),

  // The places that are taken. A list of its own, because a turn changes while its computer starts, and the doorkeeper must not start over each time.
  seats: defineTable({ turn: v.id("turns"), contest: v.boolean() }).index("by_turn", ["turn"]),

  // Signs of life. Kept apart from turns, so that a beat doesn't wake up everything that watches a turn.
  pulses: defineTable({ turn: v.id("turns"), at: v.number(), step: v.string(), marks: v.number() }).index("by_turn", ["turn"]),

  // The free credit, in micro-dollars. Only the doorkeeper in admission.ts pays back into it, one batch at a time.
  // `computers` counts those that really came. `given` never goes down, so that no two visitors have the same number.
  pots: defineTable({ name: potName, computers: v.number(), given: v.optional(v.number()), left: v.number(), day: v.number(), daySpent: v.number(), hour: v.number(), hourSpent: v.number() }).index("by_name", ["name"]),

  // Money that comes back. `unused`: no computer ever came for it.
  refunds: defineTable({ pot: potName, amount: v.number(), heldAt: v.number(), unused: v.boolean() }),

  // Where people clicked and what the photo turned into. Nothing else about them.
  answers: defineTable({ turn: v.id("turns"), x: v.number(), y: v.number(), colour, at: v.commitTs() }).index("by_at", ["at"]),

  // How many visitors were stuck at each step, and what the programs' own manuals say about the teachers' steps (firecrawl.ts).
  stuck: defineTable({ step: v.string(), people: v.number() }).index("by_step", ["step"]),
  manual: defineTable({ lines: v.array(v.object({ step: v.string(), says: v.string(), url: v.string() })), readAt: v.number() }),

  // How full the house is: one tiny document that every open page watches, renewed at most every ten seconds.
  house: defineTable({
    inside: v.number(),
    computers: v.number(),
    left: v.object({ everyone: v.number(), contest: v.number() }), // turns left today
    line: v.array(v.id("turns")), // who waits, in order. Here, so that a long line costs no more to watch
  }),

  // Everyone's sea: the newest 200 clicks and the newest 200 boats, each packed into one number, and a count of them all.
  sea: defineTable({ dots: v.array(v.number()), boats: v.optional(v.array(v.number())), totals: v.object({ pink: v.number(), white: v.number(), green: v.number(), other: v.number(), photo: v.optional(v.number()), together: v.optional(v.number()), apart: v.optional(v.number()), poster: v.optional(v.number()) }) }),
});
