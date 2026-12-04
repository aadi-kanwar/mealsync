import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { addDays, localDateString } from "./time";

/** How many top streaks the leaderboard shows. */
export const LEADERBOARD_SIZE = 10;

export type StreakState = {
  current: number;
  best: number;
  lastSaveDate: string;
};

/**
 * The streak after a save on `today` (PG-local YYYY-MM-DD). A second save on
 * the same day changes nothing; a save the day after the last one adds a day;
 * anything later starts again at 1.
 */
export function afterSave(
  previous: StreakState | null,
  today: string,
): StreakState {
  if (previous === null) return { current: 1, best: 1, lastSaveDate: today };
  // Same day, or a clock that went backwards: already counted.
  if (previous.lastSaveDate >= today) return previous;
  const current =
    previous.lastSaveDate === addDays(today, -1) ? previous.current + 1 : 1;
  return {
    current,
    best: Math.max(previous.best, current),
    lastSaveDate: today,
  };
}

/**
 * The streak as it stands on `today`. Still alive if the last save was today
 * or yesterday (today's save can still keep it going); otherwise 0.
 */
export function currentOn(state: StreakState | null, today: string): number {
  if (state === null) return 0;
  return state.lastSaveDate === today ||
    state.lastSaveDate === addDays(today, -1)
    ? state.current
    : 0;
}

/** Counts a resident's save for today in their PG's timezone. */
export async function recordSave(
  ctx: Pick<MutationCtx, "db">,
  property: Doc<"properties">,
  resident: Doc<"residents">,
  now: number,
): Promise<void> {
  const today = localDateString(now, property.timezone);
  const row = await ctx.db
    .query("saveStreaks")
    .withIndex("by_resident", (q) => q.eq("residentId", resident._id))
    .unique();
  const next = afterSave(row, today);
  if (row === null) {
    await ctx.db.insert("saveStreaks", {
      organizationId: property.organizationId,
      propertyId: property._id,
      residentId: resident._id,
      ...next,
      updatedAt: now,
    });
  } else if (next !== row) {
    await ctx.db.patch(row._id, { ...next, updatedAt: now });
  }
}
