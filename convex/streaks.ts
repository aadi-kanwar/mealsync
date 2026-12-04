import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { residentQuery } from "./lib/functions";
import { currentOn, LEADERBOARD_SIZE } from "./lib/streaks";
import { localDateString } from "./lib/time";

/**
 * The signed-in resident's own save streak: days in a row with at least one
 * Save, and their best ever. `savedToday` is false while today's save is
 * still needed to keep the streak going.
 */
export const myStreak = residentQuery({
  args: {},
  handler: async (ctx) => {
    const { property, resident } = ctx.resident;
    const today = localDateString(Date.now(), property.timezone);
    const row = await ctx.db
      .query("saveStreaks")
      .withIndex("by_resident", (q) => q.eq("residentId", resident._id))
      .unique();
    return {
      current: currentOn(row, today),
      best: row?.best ?? 0,
      savedToday: row?.lastSaveDate === today,
    };
  },
});

const vEntry = v.object({
  rank: v.number(),
  name: v.string(),
  current: v.number(),
  isMe: v.boolean(),
});

/**
 * The top current streaks among the resident's own PG: rank, name and streak
 * only (never phone numbers or rooms). Only approved residents still living
 * there are listed. If the resident isn't in the top list, `me` gives their
 * own place.
 */
export const leaderboard = residentQuery({
  args: {},
  returns: v.object({
    entries: v.array(vEntry),
    me: v.union(vEntry, v.null()),
  }),
  handler: async (ctx) => {
    const { property, resident: self } = ctx.resident;
    const today = localDateString(Date.now(), property.timezone);
    const rows = await ctx.db
      .query("saveStreaks")
      .withIndex("by_property", (q) => q.eq("propertyId", property._id))
      .collect();

    const live: Array<{
      residentId: Id<"residents">;
      name: string;
      current: number;
    }> = [];
    for (const row of rows) {
      const current = currentOn(row, today);
      if (current === 0) continue;
      const resident = await ctx.db.get(row.residentId);
      if (
        resident === null ||
        resident.propertyId !== property._id ||
        resident.status !== "active"
      )
        continue;
      if (resident.validUntil !== undefined && resident.validUntil < today)
        continue; // moved out
      live.push({
        residentId: resident._id,
        name: resident.displayName,
        current,
      });
    }
    live.sort((a, b) => b.current - a.current || a.name.localeCompare(b.name));

    // Equal streaks share a place: 5, 5, 3 are ranked 1, 1, 3.
    const ranked = live.map((entry, i) => ({
      rank: i > 0 && live[i - 1].current === entry.current ? 0 : i + 1,
      name: entry.name,
      current: entry.current,
      isMe: entry.residentId === self._id,
      position: i,
    }));
    for (let i = 1; i < ranked.length; i++)
      if (ranked[i].rank === 0) ranked[i].rank = ranked[i - 1].rank;
    const strip = (entry: (typeof ranked)[number]) => ({
      rank: entry.rank,
      name: entry.name,
      current: entry.current,
      isMe: entry.isMe,
    });
    const entries = ranked.slice(0, LEADERBOARD_SIZE).map(strip);
    const mine = ranked.find((entry) => entry.isMe);
    return {
      entries,
      me:
        mine !== undefined && mine.position >= LEADERBOARD_SIZE
          ? strip(mine)
          : null,
    };
  },
});
