"use client";

import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { SessionTimer } from "@/components/session-timer";
import { Button } from "@/components/ui/button";
import { SPLIT_LABEL, formatTarget, type ExerciseInfo, type WeightUnit } from "@/lib/training";
import { cn } from "@/lib/utils";
import { planSectionHeading, type ActiveSession, type SessionExerciseItem } from "@/lib/workout";
import { AddExerciseSheet } from "./add-exercise-sheet";
import { addSessionExercise, closeSession } from "./session-actions";

// Active workout session shell (DESIGN.md "03 · Active session"):
// deep-green header with minimize + live timer, accordion exercise cards under
// Push/Pull/Other/Added headings (one open at a time), Add exercise, Finish.
export function ActiveSessionView({
  session,
  exercises,
  unit,
  initialNow,
}: {
  session: ActiveSession;
  exercises: ExerciseInfo[];
  unit: WeightUnit;
  initialNow: number;
}) {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const [items, setItems] = useState<SessionExerciseItem[]>(session.items);
  const [openId, setOpenId] = useState<number | null>(session.items[0]?.exerciseId ?? null);
  const [addOpen, setAddOpen] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [addingEx, startAddTransition] = useTransition();
  const [finishing, startFinishTransition] = useTransition();

  const serverItemsKey = session.items.map((i) => `${i.exerciseId}:${i.added ? 1 : 0}`).join(",");
  const [seenItemsKey, setSeenItemsKey] = useState(serverItemsKey);
  if (serverItemsKey !== seenItemsKey && !addingEx) {
    setSeenItemsKey(serverItemsKey);
    setItems(session.items);
  }

  function handleAddExercise(exerciseId: number) {
    if (items.some((i) => i.exerciseId === exerciseId)) {
      setAddOpen(false);
      setOpenId(exerciseId);
      return;
    }
    setAddError(null);
    startAddTransition(async () => {
      try {
        const result = await addSessionExercise(session.id, exerciseId);
        if (!result.ok) {
          setAddError(result.error);
          return;
        }
        setItems((prev) => [...prev, { exerciseId, added: true }]);
        setOpenId(exerciseId);
        setAddOpen(false);
      } catch {
        setAddError("No connection. Couldn't add that exercise.");
      }
    });
  }

  function handleFinish() {
    setFinishError(null);
    startFinishTransition(async () => {
      try {
        const result = await closeSession(session.id);
        if (!result.ok) setFinishError(result.error);
      } catch {
        setFinishError("No connection. Couldn't finish the session.");
      }
    });
  }

  const headings = items.map((item) => {
    const ex = byId.get(item.exerciseId);
    return ex ? planSectionHeading(ex, session.split, item.added) : null;
  });

  return (
    <main className="flex flex-1 flex-col">
      <header className="rounded-b-[26px] bg-green px-gutter pt-[calc(env(safe-area-inset-top)+14px)] pb-[30px] text-white">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            aria-label="Minimise session"
            className="grid size-10 place-items-center rounded-full bg-white/12 text-white"
          >
            <ChevronDown className="size-[18px]" strokeWidth={2.4} />
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[16px] font-bold tabular-nums">
            <span
              aria-hidden
              className="size-[11px] rounded-full bg-lime animate-breathe motion-reduce:animate-none"
            />
            <SessionTimer startedAt={session.startedAt} initialNow={initialNow} />
          </span>
        </div>

        <h1 className="mt-7 text-session text-white">{SPLIT_LABEL[session.split]}</h1>
        <p className="mt-2.5 text-[16px] font-medium text-[#A8C49A]">
          Session in progress · {items.length} {items.length === 1 ? "exercise" : "exercises"}
        </p>
      </header>

      <div className="px-gutter pb-8">
        {items.map((item, index) => {
          const ex = byId.get(item.exerciseId);
          if (!ex) return null;
          const isOpen = openId === ex.id;
          const setCount = session.sets.filter((s) => s.exerciseId === ex.id).length;
          const heading = headings[index];
          const showHeading = heading !== null && heading !== headings[index - 1];

          return (
            <div key={ex.id}>
              {showHeading && (
                <p className="mt-[22px] mb-1 text-eyebrow text-muted-foreground uppercase">{heading}</p>
              )}
              <section
                className={cn(
                  "mt-3.5 overflow-hidden rounded-card border bg-card transition-colors",
                  isOpen ? "border-lime-line" : "border-hair",
                )}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : ex.id)}
                  className="flex w-full items-center justify-between gap-3 px-[22px] py-5 text-left"
                >
                  <div className="min-w-0">
                    <div className="text-[18px] font-bold tracking-[-0.02em]">{ex.name}</div>
                    <div className="mt-0.5 text-[14px] font-medium text-muted-foreground">
                      {setCount > 0
                        ? `${setCount} of ${ex.targetSets} sets logged`
                        : `Target ${formatTarget(ex, unit)}`}
                    </div>
                  </div>
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-[30px] flex-none place-items-center rounded-full",
                      isOpen ? "bg-lime-tint text-green" : "bg-chip text-green",
                    )}
                  >
                    {isOpen ? (
                      <ChevronUp className="size-4" strokeWidth={2.4} />
                    ) : (
                      <ChevronDown className="size-4" strokeWidth={2.4} />
                    )}
                  </span>
                </button>
              </section>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="mt-3.5 flex h-[60px] w-full items-center justify-center gap-2 rounded-card border-[1.5px] border-dashed border-[#CDD1C4] text-[16px] font-bold text-[#55594F]"
        >
          <Plus className="size-[18px]" strokeWidth={2.2} />
          Add exercise
        </button>

        {finishError && (
          <p role="alert" className="mt-3 text-center text-meta text-destructive">
            {finishError}
          </p>
        )}

        <Button
          type="button"
          disabled={finishing}
          onClick={handleFinish}
          className="mt-[22px] h-primary w-full rounded-full bg-green text-row font-bold text-white hover:bg-green/90 disabled:bg-[#ECECE7] disabled:text-[#B9BBB4] disabled:opacity-100"
        >
          {finishing ? "Finishing…" : "Finish Session"}
        </Button>
      </div>

      <AddExerciseSheet
        open={addOpen}
        onOpenChange={setAddOpen}
        existingIds={new Set(items.map((i) => i.exerciseId))}
        exercises={exercises}
        unit={unit}
        description="Added to this session."
        emptyMessage="Every exercise is already in this session."
        pending={addingEx}
        error={addError}
        onSelect={handleAddExercise}
      />
    </main>
  );
}
