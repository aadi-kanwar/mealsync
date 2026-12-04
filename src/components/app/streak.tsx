"use client";

import { ChevronRight, Flame } from "lucide-react";
import Link from "next/link";
import { api } from "@convex/_generated/api";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useQuery } from "@/lib/convex";

export const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);

/** What to tell the resident about today, given their streak. */
export function streakHint(streak: {
  current: number;
  savedToday: boolean;
}): string {
  if (streak.savedToday)
    return "Saved today. Come back tomorrow to keep it going.";
  if (streak.current > 0) return "Tap Save today to keep your streak going.";
  return "Tap Save at least once a day to start a streak.";
}

/** The resident's own streak on the home screen; opens the leaderboard. */
export function StreakCard() {
  const streak = useQuery(api.streaks.myStreak, {});
  if (streak === undefined) return <Skeleton className="h-18" />;
  return (
    <Card className="transition-colors hover:bg-subtle">
      <Link href="/streaks" className="flex items-center gap-3 p-4">
        <span
          className={cn(
            "flex size-10 items-center justify-center rounded-full",
            streak.savedToday
              ? "bg-primary text-primary-foreground"
              : "bg-primary-subtle text-primary-text",
          )}
        >
          <Icon icon={Flame} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-medium">
            <span className="tabular">{days(streak.current)}</span> streak
            {streak.best > streak.current ? (
              <span className="font-normal text-foreground-secondary">
                {" "}
                · best {days(streak.best)}
              </span>
            ) : null}
          </span>
          <span className="text-sm text-foreground-secondary">
            {streakHint(streak)}
          </span>
        </span>
        <Icon icon={ChevronRight} className="text-foreground-muted" />
        <span className="sr-only">See the leaderboard</span>
      </Link>
    </Card>
  );
}
