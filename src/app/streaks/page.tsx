"use client";

import { ArrowLeft, Flame, Trophy } from "lucide-react";
import Link from "next/link";
import { api } from "@convex/_generated/api";
import { days, streakHint } from "@/components/app/streak";
import { ResidentPage } from "@/components/app/resident-page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { LoadingState } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { useQuery } from "@/lib/convex";

/** The resident's save streak and the PG's leaderboard. */
export default function StreaksPage() {
  return <ResidentPage>{() => <Streaks />}</ResidentPage>;
}

type Entry = { rank: number; name: string; current: number; isMe: boolean };

function Streaks() {
  const streak = useQuery(api.streaks.myStreak, {});
  const board = useQuery(api.streaks.leaderboard, {});
  return (
    <>
      <div>
        <Button variant="ghost" asChild className="-ml-3">
          <Link href="/home">
            <Icon icon={ArrowLeft} />
            Back
          </Link>
        </Button>
      </div>
      <PageHeader
        title="Streaks"
        description="Tap Save at least once every day. Miss a day, and the streak starts again."
      />
      {streak === undefined ? (
        <LoadingState rows={1} label="Loading your streak" />
      ) : (
        <Card className="flex items-center gap-4 p-4">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Icon icon={Flame} className="size-6" />
          </span>
          <div className="flex flex-1 flex-col gap-0.5">
            <p className="font-serif text-2xl tabular">
              {days(streak.current)}
            </p>
            <p className="text-sm text-foreground-secondary">
              Best: <span className="tabular">{days(streak.best)}</span>
            </p>
            <p className="text-sm text-foreground-secondary">
              {streakHint(streak)}
            </p>
          </div>
        </Card>
      )}
      <section className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 font-medium">
          <Icon icon={Trophy} className="text-primary-text" />
          Top streaks in your PG
        </h2>
        {board === undefined ? (
          <LoadingState rows={4} label="Loading the leaderboard" />
        ) : board.entries.length === 0 ? (
          <EmptyState
            title="No streaks yet"
            description="Save your meals today to be the first."
          />
        ) : (
          <Card>
            <ol className="divide-y divide-border">
              {board.entries.map((entry, i) => (
                <Row key={i} entry={entry} />
              ))}
            </ol>
            {board.me !== null ? (
              <ol className="border-t-2 border-border">
                <Row entry={board.me} />
              </ol>
            ) : null}
          </Card>
        )}
      </section>
    </>
  );
}

function Row({ entry }: { entry: Entry }) {
  return (
    <li
      className={cn(
        "flex items-center gap-3 px-4 py-3",
        entry.isMe && "bg-primary-subtle",
      )}
    >
      <span className="w-8 text-sm text-foreground-secondary tabular">
        #{entry.rank}
      </span>
      <span className="min-w-0 flex-1 truncate font-medium">
        {entry.name}
        {entry.isMe ? (
          <span className="font-normal text-foreground-secondary"> (you)</span>
        ) : null}
      </span>
      <span className="text-sm tabular">{days(entry.current)}</span>
    </li>
  );
}
