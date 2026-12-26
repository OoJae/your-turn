import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("wipe forgotten computers", { minutes: 10 }, internal.daytona.sweep, {});
crons.daily("start the day's count", { hourUTC: 0, minuteUTC: 0 }, internal.answers.newDay, {}); // on the dot, because the money's day changes then
crons.daily("forget old visits", { hourUTC: 3, minuteUTC: 17 }, internal.visits.forget, {});
crons.weekly("read GIMP's manual again", { dayOfWeek: "monday", hourUTC: 4, minuteUTC: 23 }, internal.firecrawl.read, {});
export default crons;
