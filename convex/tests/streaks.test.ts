import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { afterSave, currentOn } from "../lib/streaks";
import {
  createActiveResident,
  createProperty,
  createSignedUp,
  createStaff,
  errorCode,
  setupTest,
  type T,
} from "./harness.test-utils";

// Sat 24 Oct 2026, 10:00 IST (04:30 UTC).
const DAY = 86_400_000;
const START = Date.UTC(2026, 9, 24, 4, 30);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(START);
});
afterEach(() => {
  vi.useRealTimers();
});

async function setup() {
  const t = await setupTest();
  const property = await createProperty(t);
  return { t, property };
}

type Resident = Awaited<ReturnType<typeof createActiveResident>>;

/** One Save tap: the resident's answer for the next meal that is still open. */
async function tapSave(
  t: T,
  resident: Resident,
  selection: "yes" | "no" = "yes",
) {
  await t.mutation(internal.meals.generateUpcoming, {});
  const now = Date.now();
  const open = await t.run(async (ctx) => {
    const all = await ctx.db.query("mealServices").collect();
    return all
      .filter((s) => s.cutoffAt > now)
      .sort((a, b) => a.cutoffAt - b.cutoffAt)[0];
  });
  return await resident.as.mutation(api.meals.saveChoices, {
    choices: [{ mealServiceId: open._id, selection }],
  });
}

const myStreak = (resident: Resident) =>
  resident.as.query(api.streaks.myStreak, {});
const leaderboard = (resident: Resident) =>
  resident.as.query(api.streaks.leaderboard, {});

describe("streak rules", () => {
  test("a save the day after adds a day; a gap starts again at 1; the best is kept", () => {
    let s = afterSave(null, "2026-10-24");
    expect(s).toEqual({ current: 1, best: 1, lastSaveDate: "2026-10-24" });
    expect(afterSave(s, "2026-10-24")).toBe(s); // same day: counted once
    s = afterSave(s, "2026-10-25");
    s = afterSave(s, "2026-10-26");
    expect(s).toMatchObject({ current: 3, best: 3 });
    s = afterSave(s, "2026-10-28"); // missed the 27th
    expect(s).toEqual({ current: 1, best: 3, lastSaveDate: "2026-10-28" });
  });

  test("works across month and year ends", () => {
    expect(
      afterSave(
        { current: 4, best: 4, lastSaveDate: "2026-12-31" },
        "2027-01-01",
      ).current,
    ).toBe(5);
    expect(
      afterSave(
        { current: 2, best: 2, lastSaveDate: "2027-02-28" },
        "2027-03-01",
      ).current,
    ).toBe(3);
  });

  test("a streak is still alive the day after the last save, and gone the day after that", () => {
    const s = { current: 6, best: 9, lastSaveDate: "2026-10-24" };
    expect(currentOn(s, "2026-10-24")).toBe(6);
    expect(currentOn(s, "2026-10-25")).toBe(6);
    expect(currentOn(s, "2026-10-26")).toBe(0);
    expect(currentOn(null, "2026-10-26")).toBe(0);
  });
});

describe("counting saves", () => {
  test("no streak before the first save", async () => {
    const { t } = await setup();
    const resident = await createActiveResident(t);
    expect(await myStreak(resident)).toEqual({
      current: 0,
      best: 0,
      savedToday: false,
    });
  });

  test("several saves on one day count once, and a save with nothing changed still counts", async () => {
    const { t } = await setup();
    const resident = await createActiveResident(t);
    await tapSave(t, resident, "yes");
    expect(await myStreak(resident)).toEqual({
      current: 1,
      best: 1,
      savedToday: true,
    });
    vi.setSystemTime(START + 3_600_000);
    await tapSave(t, resident, "no");
    expect((await myStreak(resident)).current).toBe(1);

    // Next day: the same answer again (nothing changes) still keeps the streak.
    vi.setSystemTime(START + DAY);
    expect((await myStreak(resident)).savedToday).toBe(false);
    await tapSave(t, resident, "no");
    const result = await tapSave(t, resident, "no");
    expect(result.changed).toBe(0);
    expect(await myStreak(resident)).toEqual({
      current: 2,
      best: 2,
      savedToday: true,
    });
  });

  test("a missed day ends the streak; the best is remembered", async () => {
    const { t } = await setup();
    const resident = await createActiveResident(t);
    for (let day = 0; day < 3; day++) {
      vi.setSystemTime(START + day * DAY);
      await tapSave(t, resident);
    }
    expect(await myStreak(resident)).toMatchObject({ current: 3, best: 3 });

    // Day 4 is missed (a leave day is no different). On day 5 it's gone.
    vi.setSystemTime(START + 4 * DAY);
    expect(await myStreak(resident)).toEqual({
      current: 0,
      best: 3,
      savedToday: false,
    });
    await tapSave(t, resident);
    expect(await myStreak(resident)).toEqual({
      current: 1,
      best: 3,
      savedToday: true,
    });
  });

  test("days follow the PG's clock (India), not UTC", async () => {
    const { t } = await setup();
    const resident = await createActiveResident(t);
    vi.setSystemTime(Date.UTC(2026, 9, 24, 18, 29)); // 24 Oct 23:59 IST
    await tapSave(t, resident);
    vi.setSystemTime(Date.UTC(2026, 9, 24, 18, 31)); // 25 Oct 00:01 IST, still the 24th in UTC
    await tapSave(t, resident);
    expect((await myStreak(resident)).current).toBe(2);
  });

  test("a save that fails doesn't count", async () => {
    const { t } = await setup();
    const resident = await createActiveResident(t);
    await t.mutation(internal.meals.generateUpcoming, {});
    // At 10 AM, today's breakfast closed at 6 AM.
    const closed = await t.run(async (ctx) => {
      const all = await ctx.db.query("mealServices").collect();
      return all.find(
        (s) => s.serviceDate === "2026-10-24" && s.mealType === "breakfast",
      )!;
    });
    expect(
      await errorCode(
        resident.as.mutation(api.meals.saveChoices, {
          choices: [{ mealServiceId: closed._id, selection: "yes" }],
        }),
      ),
    ).toBe("CUTOFF_PASSED");
    expect(
      await errorCode(
        resident.as.mutation(api.meals.saveChoices, { choices: [] }),
      ),
    ).toBe("INVALID_INPUT");
    expect((await myStreak(resident)).current).toBe(0);
    expect(
      await t.run((ctx) => ctx.db.query("saveStreaks").collect()),
    ).toHaveLength(0);
  });
});

describe("leaderboard", () => {
  test("ranks residents of the same PG by current streak, with ties sharing a place", async () => {
    const { t } = await setup();
    const asha = await createActiveResident(t, "Asha", "101");
    const ravi = await createActiveResident(t, "Ravi", "102");
    const meena = await createActiveResident(t, "Meena", "103");
    await createActiveResident(t, "Never Saved", "104");
    // Asha 3 days, Ravi and Meena 2 days each.
    for (let day = 0; day < 3; day++) {
      vi.setSystemTime(START + day * DAY);
      await tapSave(t, asha);
      if (day > 0) {
        await tapSave(t, ravi);
        await tapSave(t, meena);
      }
    }
    const board = await leaderboard(ravi);
    expect(board.entries).toEqual([
      { rank: 1, name: "Asha", current: 3, isMe: false },
      { rank: 2, name: "Meena", current: 2, isMe: false },
      { rank: 2, name: "Ravi", current: 2, isMe: true },
    ]);
    expect(board.me).toBeNull();
  });

  test("shows only names and streaks: never phone numbers or rooms", async () => {
    const { t } = await setup();
    const asha = await createActiveResident(t, "Asha", "101");
    await tapSave(t, asha);
    const board = await leaderboard(asha);
    const text = JSON.stringify(board);
    expect(text).not.toContain(asha.phone);
    expect(text).not.toContain("101");
    for (const entry of board.entries)
      expect(Object.keys(entry).sort()).toEqual([
        "current",
        "isMe",
        "name",
        "rank",
      ]);
  });

  test("leaves out other PGs, broken streaks and people who have moved out", async () => {
    const { t, property } = await setup();
    const asha = await createActiveResident(t, "Asha", "101");
    const gone = await createActiveResident(t, "Moved Out", "102");
    const lapsed = await createActiveResident(t, "Lapsed", "103");
    await tapSave(t, lapsed); // 24 Oct: broken by the 26th
    vi.setSystemTime(START + 2 * DAY);
    await tapSave(t, asha);
    await tapSave(t, gone);
    await t.run(async (ctx) => {
      await ctx.db.patch(gone.residentId, { validUntil: "2026-10-25" });
      // A resident of another PG with a long streak.
      const other = await ctx.db.insert("properties", {
        organizationId: property.organizationId,
        name: "Other PG",
        slug: "other",
        timezone: "Asia/Kolkata",
        status: "active",
        reminderSettings: { bannerMinutesBeforeCutoff: 120 },
      });
      const userId = await ctx.db.insert("users", { phone: "+919999999999" });
      const residentId: Id<"residents"> = await ctx.db.insert("residents", {
        organizationId: property.organizationId,
        propertyId: other,
        userId,
        displayName: "Elsewhere",
        roomNumber: "1",
        status: "active",
        createdAt: Date.now(),
      });
      await ctx.db.insert("saveStreaks", {
        organizationId: property.organizationId,
        propertyId: other,
        residentId,
        current: 50,
        best: 50,
        lastSaveDate: "2026-10-26",
        updatedAt: Date.now(),
      });
    });
    const board = await leaderboard(asha);
    expect(board.entries.map((e) => e.name)).toEqual(["Asha"]);
  });

  test("a resident outside the top 10 still sees their own place", async () => {
    const { t } = await setup();
    const people: Resident[] = [];
    for (let i = 0; i < 11; i++)
      people.push(
        await createActiveResident(
          t,
          `Person ${String(i).padStart(2, "0")}`,
          `${i}`,
        ),
      );
    // Everyone saves on 2 days in a row except the last person, who saves once.
    for (let day = 0; day < 2; day++) {
      vi.setSystemTime(START + day * DAY);
      for (let i = 0; i < 11; i++)
        if (day === 1 || i < 10) await tapSave(t, people[i]);
    }
    const board = await leaderboard(people[10]);
    expect(board.entries).toHaveLength(10);
    expect(board.entries.every((e) => !e.isMe)).toBe(true);
    expect(board.me).toEqual({
      rank: 11,
      name: "Person 10",
      current: 1,
      isMe: true,
    });
  });

  test("only approved residents can see streaks", async () => {
    const { t } = await setup();
    const pending = await createSignedUp(t);
    const warden = await createStaff(t, "warden");
    expect(await errorCode(pending.as.query(api.streaks.myStreak, {}))).toBe(
      "RESIDENT_NOT_ACTIVE",
    );
    expect(await errorCode(pending.as.query(api.streaks.leaderboard, {}))).toBe(
      "RESIDENT_NOT_ACTIVE",
    );
    expect(await errorCode(warden.as.query(api.streaks.leaderboard, {}))).toBe(
      "FORBIDDEN",
    );
    expect(await errorCode(t.query(api.streaks.myStreak, {}))).toBe(
      "NOT_SIGNED_IN",
    );
  });
});
