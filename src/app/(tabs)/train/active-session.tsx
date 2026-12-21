"use client";

import { ChevronDown, ChevronUp, CloudOff, Minus, Plus, Repeat } from "lucide-react";
import Link from "next/link";
import { useOffline } from "next/offline";
import { useRef, useState, useTransition } from "react";
import { SessionTimer } from "@/components/session-timer";
import { Button } from "@/components/ui/button";
import {
  KG_PER_LB,
  SPLIT_LABEL,
  formatTarget,
  formatWeight,
  type ExerciseInfo,
  type WeightUnit,
} from "@/lib/training";
import { cn } from "@/lib/utils";
import {
  SET_LIMITS,
  draftFromExercise,
  formatRestMinutes,
  minutesToSeconds,
  planSectionHeading,
  secondsToMinutes,
  type ActiveSession,
  type LoggedSet,
  type SessionExerciseItem,
} from "@/lib/workout";
import { AddExerciseSheet } from "./add-exercise-sheet";
import { addSessionExercise, closeSession, logSet } from "./session-actions";

type PendingSet = {
  tempId: string;
  exerciseId: number;
  reps: number;
  weightKg: number | null;
  restSeconds: number | null;
  toFailure: boolean;
};

type DraftState = {
  reps: number;
  weightKg: number;
  weightText: string;
  restText: string;
  toFailure: boolean;
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, n));
const toWeightText = (kg: number, unit: WeightUnit) => String(round2(unit === "kg" ? kg : kg / KG_PER_LB));

function makeInitialDraft(
  ex: ExerciseInfo,
  unit: WeightUnit,
  sessionSets: LoggedSet[],
  fallbackLast: ActiveSession["lastSetsByExercise"][number] | undefined,
): DraftState {
  const lastInSession = sessionSets.filter((s) => s.exerciseId === ex.id).at(-1);
  const draft = draftFromExercise(ex, lastInSession ?? fallbackLast, {
    keepFailure: Boolean(lastInSession),
  });
  return {
    reps: draft.reps,
    weightKg: draft.weightKg,
    weightText: toWeightText(draft.weightKg, unit),
    restText: String(draft.restMin),
    toFailure: draft.toFailure,
  };
}

// Active workout session screen (DESIGN.md "03 · Active session"):
// - Deep-green rounded header with minimize chevron, live timer pill, split name
// - Offline / pending-sync pill when signal drops at the gym (useOffline)
// - Accordion exercise cards (Push/Pull/Other/Added headings), one open at a time
// - Set logger: logged sets, pre-filled reps + weight steppers, rest (min),
//   to-failure switch, one-tap Repeat Last Set + Log Set
// - Add exercise sheet + Finish Session (discards empty sessions)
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
  const isOffline = useOffline();
  const byId = new Map(exercises.map((e) => [e.id, e]));

  const [items, setItems] = useState<SessionExerciseItem[]>(session.items);
  const [confirmedSets, setConfirmedSets] = useState<LoggedSet[]>(session.sets);
  const [pendingSets, setPendingSets] = useState<PendingSet[]>([]);
  const [openId, setOpenId] = useState<number | null>(session.items[0]?.exerciseId ?? null);
  const [lastAnimatedKey, setLastAnimatedKey] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<number, DraftState>>(() => {
    const initial: Record<number, DraftState> = {};
    for (const item of session.items) {
      const ex = byId.get(item.exerciseId);
      if (ex) {
        initial[ex.id] = makeInitialDraft(ex, unit, session.sets, session.lastSetsByExercise[ex.id]);
      }
    }
    return initial;
  });

  const [addOpen, setAddOpen] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [logError, setLogError] = useState<string | null>(null);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [addingEx, startAddTransition] = useTransition();
  const [finishing, startFinishTransition] = useTransition();

  // Serialize logSet Server Actions so rapid taps (including offline queued sets)
  // reach Postgres in exact tap order and get contiguous set_index values.
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const tempSeqRef = useRef(0);

  // Merge fresh server items/sets on revalidation without dropping optimistic ones.
  const serverItemsKey = session.items.map((i) => `${i.exerciseId}:${i.added ? 1 : 0}`).join(",");
  const [seenItemsKey, setSeenItemsKey] = useState(serverItemsKey);
  if (serverItemsKey !== seenItemsKey && !addingEx) {
    setSeenItemsKey(serverItemsKey);
    setItems(session.items);
  }

  const serverSetsKey = session.sets.map((s) => s.id).join(",");
  const [seenSetsKey, setSeenSetsKey] = useState(serverSetsKey);
  if (serverSetsKey !== seenSetsKey) {
    setSeenSetsKey(serverSetsKey);
    setConfirmedSets((prev) => {
      const bySetId = new Map<number, LoggedSet>();
      for (const s of prev) bySetId.set(s.id, s);
      for (const s of session.sets) bySetId.set(s.id, s);
      return [...bySetId.values()].sort((a, b) => a.setIndex - b.setIndex || a.id - b.id);
    });
  }

  function getDraft(ex: ExerciseInfo): DraftState {
    return (
      drafts[ex.id] ?? makeInitialDraft(ex, unit, confirmedSets, session.lastSetsByExercise[ex.id])
    );
  }

  function updateDraft(exerciseId: number, updater: (prev: DraftState) => DraftState) {
    const ex = byId.get(exerciseId);
    if (!ex) return;
    setDrafts((prev) => ({
      ...prev,
      [exerciseId]: updater(prev[exerciseId] ?? getDraft(ex)),
    }));
  }

  function setsFor(exerciseId: number) {
    const confirmed = confirmedSets
      .filter((s) => s.exerciseId === exerciseId)
      .map((s) => ({
        key: `s-${s.id}`,
        reps: s.reps,
        weightKg: s.weightKg,
        restSeconds: s.restSeconds,
        toFailure: s.toFailure,
        pending: false,
      }));
    const pending = pendingSets
      .filter((s) => s.exerciseId === exerciseId)
      .map((s) => ({
        key: s.tempId,
        reps: s.reps,
        weightKg: s.weightKg,
        restSeconds: s.restSeconds,
        toFailure: s.toFailure,
        pending: true,
      }));
    return [...confirmed, ...pending];
  }

  function enqueueLogSet(
    ex: ExerciseInfo,
    payload: { reps: number; weightKg: number | null; restSeconds: number | null; toFailure: boolean },
  ) {
    setLogError(null);
    const tempId = `p-${++tempSeqRef.current}`;
    const optimistic: PendingSet = {
      tempId,
      exerciseId: ex.id,
      ...payload,
    };
    setPendingSets((prev) => [...prev, optimistic]);
    setLastAnimatedKey(tempId);

    queueRef.current = queueRef.current.then(async () => {
      try {
        const result = await logSet({
          sessionId: session.id,
          exerciseId: ex.id,
          ...payload,
        });
        setPendingSets((prev) => prev.filter((p) => p.tempId !== tempId));
        if (result.ok) {
          setConfirmedSets((prev) =>
            prev.some((s) => s.id === result.set.id) ? prev : [...prev, result.set],
          );
        } else {
          setLogError(result.error);
        }
      } catch {
        setPendingSets((prev) => prev.filter((p) => p.tempId !== tempId));
        setLogError("Couldn't log that set. Check your connection and try again.");
      }
    });
  }

  function parseWeightKg(text: string, fallbackKg: number): number {
    const value = Number(text.replace(",", "."));
    if (text.trim() === "" || !Number.isFinite(value)) return fallbackKg;
    return round2(clamp(unit === "kg" ? value : value * KG_PER_LB, SET_LIMITS.kg));
  }

  function parseRestSeconds(text: string, fallbackSec: number): number | null {
    const trimmed = text.trim();
    if (trimmed === "") return null;
    const value = Number(trimmed.replace(",", "."));
    if (!Number.isFinite(value) || value < 0) return fallbackSec;
    return minutesToSeconds(value);
  }

  function handleLogDraft(ex: ExerciseInfo) {
    const d = getDraft(ex);
    const weightKg = ex.tracksWeight ? parseWeightKg(d.weightText, d.weightKg) : null;
    const restSeconds = parseRestSeconds(d.restText, ex.defaultRestSeconds);
    // Commit any typed values into the draft so the next set stays in sync.
    if (weightKg !== null) {
      updateDraft(ex.id, (prev) => ({
        ...prev,
        weightKg,
        weightText: toWeightText(weightKg, unit),
      }));
    }
    enqueueLogSet(ex, {
      reps: d.reps,
      weightKg,
      restSeconds,
      toFailure: d.toFailure,
    });
  }

  function handleRepeatLast(ex: ExerciseInfo) {
    const last = setsFor(ex.id).at(-1);
    if (!last) return;
    const nextWeightKg = last.weightKg ?? ex.targetWeightKg;
    updateDraft(ex.id, () => ({
      reps: last.reps,
      weightKg: nextWeightKg,
      weightText: toWeightText(nextWeightKg, unit),
      restText: String(secondsToMinutes(last.restSeconds, ex.defaultRestSeconds)),
      toFailure: last.toFailure,
    }));
    enqueueLogSet(ex, {
      reps: last.reps,
      weightKg: last.weightKg,
      restSeconds: last.restSeconds,
      toFailure: last.toFailure,
    });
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

  const waitingToSync = isOffline || pendingSets.length > 0;
  const totalLogged = confirmedSets.length + pendingSets.length;

  return (
    <main className="flex flex-1 flex-col">
      {/* Deep-green active session header */}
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
          {totalLogged > 0 ? ` · ${totalLogged} ${totalLogged === 1 ? "set" : "sets"}` : ""}
        </p>

        {(isOffline || pendingSets.length > 0) && (
          <div
            role="status"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 text-[13px] font-semibold text-lime"
          >
            <CloudOff className="size-4 flex-none" strokeWidth={2.2} />
            <span>
              {isOffline
                ? pendingSets.length > 0
                  ? `Offline · ${pendingSets.length} ${pendingSets.length === 1 ? "set" : "sets"} will sync when connected`
                  : "Offline · sets will sync when connected"
                : `Syncing ${pendingSets.length} ${pendingSets.length === 1 ? "set" : "sets"}…`}
            </span>
          </div>
        )}
      </header>

      <div className="px-gutter pb-8">
        {logError && (
          <p role="alert" className="mt-4 text-meta text-destructive">
            {logError}
          </p>
        )}

        {items.map((item, index) => {
          const ex = byId.get(item.exerciseId);
          if (!ex) return null;
          const isOpen = openId === ex.id;
          const exSets = setsFor(ex.id);
          const heading = headings[index];
          const showHeading = heading !== null && heading !== headings[index - 1];
          const draft = getDraft(ex);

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
                      {exSets.length > 0
                        ? `${exSets.length} of ${ex.targetSets} sets logged`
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

                {isOpen && (
                  <div className="px-[22px] pb-[22px]">
                    {/* Logged sets */}
                    <div className="mb-[18px] border-t border-hair">
                      {exSets.map((st, idx) => {
                        const main =
                          `${st.reps} reps` +
                          (st.weightKg !== null ? ` · ${formatWeight(st.weightKg, unit)}` : "");
                        const metaParts = [
                          st.toFailure && "to failure",
                          formatRestMinutes(st.restSeconds),
                          st.pending && (isOffline ? "will sync" : "saving…"),
                        ].filter(Boolean);
                        return (
                          <div
                            key={st.key}
                            className={cn(
                              "flex min-h-[52px] items-center gap-3 border-b border-hair py-2",
                              st.key === lastAnimatedKey && "animate-slide motion-reduce:animate-none",
                            )}
                          >
                            <span className="grid size-6 flex-none place-items-center rounded-full bg-chip text-[12px] font-bold text-muted-foreground tabular-nums">
                              {idx + 1}
                            </span>
                            <span className="flex-1 text-[17px] font-bold tracking-[-0.01em] tabular-nums">
                              {main}
                            </span>
                            {metaParts.length > 0 && (
                              <span className="text-right text-[14px] font-medium text-muted-foreground">
                                {metaParts.join(" · ")}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Next set header + target */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-eyebrow text-muted-foreground uppercase">
                        Set {exSets.length + 1}
                      </span>
                      <span className="text-eyebrow text-green-soft uppercase">
                        Target {formatTarget(ex, unit)}
                      </span>
                    </div>

                    {/* Reps stepper */}
                    <div className="mt-2 flex items-center rounded-field border border-[#ECEDE7] bg-field py-2.5 pr-3 pl-[18px]">
                      <span className="flex-1 text-[15px] font-semibold text-[#55594F]">Reps</span>
                      <StepperButton
                        label="Fewer reps"
                        onClick={() =>
                          updateDraft(ex.id, (prev) => ({
                            ...prev,
                            reps: clamp(prev.reps - 1, SET_LIMITS.reps),
                          }))
                        }
                      >
                        <Minus />
                      </StepperButton>
                      <b
                        aria-label="Reps"
                        className="w-[86px] text-center text-[32px] leading-none font-extrabold tracking-[-0.03em] tabular-nums"
                      >
                        {draft.reps}
                      </b>
                      <StepperButton
                        label="More reps"
                        onClick={() =>
                          updateDraft(ex.id, (prev) => ({
                            ...prev,
                            reps: clamp(prev.reps + 1, SET_LIMITS.reps),
                          }))
                        }
                      >
                        <Plus />
                      </StepperButton>
                    </div>

                    {/* Weight stepper (capability-driven: tracksWeight) */}
                    {ex.tracksWeight && (
                      <div className="mt-2 flex items-center rounded-field border border-[#ECEDE7] bg-field py-2.5 pr-3 pl-[18px]">
                        <span className="flex-1 text-[15px] font-semibold text-[#55594F]">Weight</span>
                        <StepperButton
                          label="Less weight"
                          onClick={() => {
                            const currentKg = parseWeightKg(draft.weightText, draft.weightKg);
                            const nextKg = round2(clamp(currentKg - ex.weightStepKg, SET_LIMITS.kg));
                            updateDraft(ex.id, (prev) => ({
                              ...prev,
                              weightKg: nextKg,
                              weightText: toWeightText(nextKg, unit),
                            }));
                          }}
                        >
                          <Minus />
                        </StepperButton>
                        <span className="flex w-[98px] items-baseline justify-center gap-0.5">
                          <input
                            aria-label={`Weight in ${unit}`}
                            inputMode="decimal"
                            value={draft.weightText}
                            onChange={(e) =>
                              updateDraft(ex.id, (prev) => ({ ...prev, weightText: e.target.value }))
                            }
                            onBlur={() => {
                              const nextKg = parseWeightKg(draft.weightText, draft.weightKg);
                              updateDraft(ex.id, (prev) => ({
                                ...prev,
                                weightKg: nextKg,
                                weightText: toWeightText(nextKg, unit),
                              }));
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") e.currentTarget.blur();
                            }}
                            className="w-[70px] bg-transparent text-center text-[30px] leading-none font-extrabold tracking-[-0.03em] tabular-nums outline-none"
                          />
                          <span className="text-[14px] font-bold text-muted-foreground">{unit}</span>
                        </span>
                        <StepperButton
                          label="More weight"
                          onClick={() => {
                            const currentKg = parseWeightKg(draft.weightText, draft.weightKg);
                            const nextKg = round2(clamp(currentKg + ex.weightStepKg, SET_LIMITS.kg));
                            updateDraft(ex.id, (prev) => ({
                              ...prev,
                              weightKg: nextKg,
                              weightText: toWeightText(nextKg, unit),
                            }));
                          }}
                        >
                          <Plus />
                        </StepperButton>
                      </div>
                    )}

                    {/* Rest (min) — manual typed input, no live rest timer */}
                    <label className="mt-4 block">
                      <span className="text-eyebrow text-muted-foreground uppercase">Rest (min)</span>
                      <div className="mt-2 flex h-[56px] items-center rounded-field bg-field px-[18px]">
                        <input
                          inputMode="decimal"
                          value={draft.restText}
                          onChange={(e) =>
                            updateDraft(ex.id, (prev) => ({ ...prev, restText: e.target.value }))
                          }
                          className="min-w-0 flex-1 border-0 bg-transparent text-[20px] font-bold tabular-nums outline-none"
                        />
                        <span className="text-[14px] font-semibold text-muted-foreground">min</span>
                      </div>
                    </label>

                    {/* To-failure switch */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={draft.toFailure}
                      onClick={() =>
                        updateDraft(ex.id, (prev) => ({ ...prev, toFailure: !prev.toFailure }))
                      }
                      className="mt-4 flex w-full items-center justify-between rounded-field bg-field px-[18px] py-3.5 text-[15px] font-semibold text-[#55594F]"
                    >
                      <span>To failure</span>
                      <span
                        aria-hidden
                        className={cn(
                          "relative h-7 w-[46px] rounded-full transition-colors",
                          draft.toFailure ? "bg-lime" : "bg-[#D9DBD3]",
                        )}
                      >
                        <span
                          className={cn(
                            "absolute top-[3px] left-[3px] size-[22px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.15)] transition-transform",
                            draft.toFailure && "translate-x-[18px]",
                          )}
                        />
                      </span>
                    </button>

                    {/* Repeat Last Set + Log Set */}
                    <div className="mt-5 grid grid-cols-2 gap-2.5">
                      <Button
                        type="button"
                        disabled={exSets.length === 0}
                        onClick={() => handleRepeatLast(ex)}
                        className="h-logger rounded-full border border-lime-line bg-lime-tint px-2.5 text-[16px] font-bold text-green hover:bg-lime-tint/80 disabled:border-transparent disabled:bg-[#ECECE7] disabled:text-[#B9BBB4] disabled:opacity-100"
                      >
                        <Repeat className="size-[18px]" strokeWidth={2} />
                        Repeat Last Set
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleLogDraft(ex)}
                        className="h-logger rounded-full bg-lime px-2.5 text-[16px] font-bold text-green hover:bg-lime/90"
                      >
                        Log Set
                      </Button>
                    </div>
                  </div>
                )}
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
          disabled={finishing || waitingToSync}
          onClick={handleFinish}
          className="mt-[22px] h-primary w-full rounded-full bg-green text-row font-bold text-white hover:bg-green/90 disabled:bg-[#ECECE7] disabled:text-[#B9BBB4] disabled:opacity-100"
        >
          {finishing
            ? "Finishing…"
            : waitingToSync
              ? "Waiting to sync before finishing…"
              : "Finish Session"}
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

function StepperButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-[46px] flex-none place-items-center rounded-full border border-hair bg-card text-green active:scale-95 [&_svg]:size-[18px] [&_svg]:stroke-[2.4]"
    >
      {children}
    </button>
  );
}
