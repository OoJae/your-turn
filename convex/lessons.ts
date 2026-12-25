import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

/** A lesson was filmed: from now on visitors get a copy of this saved computer. Film and computer must belong together. */
export const publish = internalMutation({
  args: { slug: v.string(), title: v.string(), snapshot: v.string() },
  handler: async (ctx, lesson) => {
    const old = await ctx.db.query("lessons").withIndex("by_slug", (q) => q.eq("slug", lesson.slug)).unique();
    if (old) await ctx.db.replace("lessons", old._id, lesson); else await ctx.db.insert("lessons", lesson);
  },
});
