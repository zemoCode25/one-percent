"use client";

import { Check, ChevronDown, Clock, CloudOff, Dumbbell, Minus, Plus, Repeat, Trash2, Zap } from "lucide-react";
import Link from "next/link";
import { useOffline } from "next/offline";
import { useEffect, useRef, useState, useTransition } from "react";
import { SessionTimer } from "@/components/session-timer";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { clearRest, startRest } from "@/lib/rest-timer";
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
import { addSessionExercise, cancelSession, closeSession, deleteSet, logSet } from "./session-actions";
import { useShowResult } from "./workout-result";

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
  weightKg: number | null;
  weightText: string;
  restText: string;
  toFailure: boolean;
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, n));
const toWeightText = (kg: number | null, unit: WeightUnit) =>
  kg === null ? "" : String(round2(unit === "kg" ? kg : kg / KG_PER_LB));

function makeInitialDraft(
  ex: ExerciseInfo,
  unit: WeightUnit,
  sessionSets: LoggedSet[],
  fallbackLast: ActiveSession["lastSetsByExercise"][number] | undefined,
): DraftState {
  const lastInSession = sessionSets.filter((s) => s.exerciseId === ex.id).at(-1);
  const draft = draftFromExercise(ex, lastInSession ?? fallbackLast, {
    sameSession: Boolean(lastInSession),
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
// - Each saved set can be deleted (second tap confirms)
// - Logging a set starts the rest timer (RestBar, drawn by MiniSessionBar)
// - Add exercise sheet + Finish Session (discards empty sessions), then its result
// - Cancel session, behind a confirmation: deletes the session and its sets
export function ActiveSessionView({
  session,
  exercises,
  unit,
  name,
  initialNow,
}: {
  session: ActiveSession;
  exercises: ExerciseInfo[];
  unit: WeightUnit;
  /** For sharing the result. */
  name: string | null;
  initialNow: number;
}) {
  const isOffline = useOffline();
  const showResult = useShowResult();
  const byId = new Map(exercises.map((e) => [e.id, e]));

  const [items, setItems] = useState<SessionExerciseItem[]>(session.items);
  const [savedSets, setConfirmedSets] = useState<LoggedSet[]>(session.sets);
  // Hidden as soon as they're deleted. Kept by id, so a page refresh that was
  // already on its way can't bring one back.
  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  const [deleting, setDeleting] = useState(0);
  const confirmedSets = savedSets.filter((s) => !deletedIds.includes(s.id));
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
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelling, startCancelTransition] = useTransition();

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
        id: s.id as number | null,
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
        id: null,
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
    startRest(session.id, payload.restSeconds);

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

  function handleDeleteSet(setId: number) {
    setLogError(null);
    // The newest set started the rest timer, so its rest goes with it.
    if (pendingSets.length === 0 && setId === Math.max(...confirmedSets.map((s) => s.id))) clearRest();
    setDeletedIds((prev) => [...prev, setId]);
    setDeleting((n) => n + 1);
    const restore = (message: string) => {
      setDeletedIds((prev) => prev.filter((id) => id !== setId));
      setLogError(message);
    };
    queueRef.current = queueRef.current.then(async () => {
      try {
        const result = await deleteSet(setId);
        if (!result.ok) restore(result.error);
      } catch {
        restore("Couldn't delete that set. Check your connection and try again.");
      } finally {
        setDeleting((n) => n - 1);
      }
    });
  }

  function parseWeightKg(text: string, fallbackKg: number | null): number | null {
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
    if (ex.tracksWeight && weightKg === null) {
      setLogError(`Add a weight for ${ex.name} first.`);
      return;
    }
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
        if (result.ok) {
          clearRest();
          if (result.workout) showResult(result.workout, unit, name);
        } else setFinishError(result.error);
      } catch {
        setFinishError("No connection. Couldn't finish the session.");
      }
    });
  }

  function handleCancel() {
    setCancelError(null);
    startCancelTransition(async () => {
      try {
        const result = await cancelSession(session.id);
        if (result.ok) clearRest();
        else setCancelError(result.error);
      } catch {
        setCancelError("No connection. Couldn't cancel the session.");
      }
    });
  }

  const headings = items.map((item) => {
    const ex = byId.get(item.exerciseId);
    return ex ? planSectionHeading(ex, session.split, item.added) : null;
  });

  // A logged set makes the open exercise a row taller, which pushed its buttons
  // under the rest bar. The scroll margin on them is the room the bar needs.
  const actionsRef = useRef<HTMLDivElement>(null);
  const openRows = `${openId}:${openId === null ? 0 : setsFor(openId).length}`;
  const shownRows = useRef(openRows);
  useEffect(() => {
    if (shownRows.current === openRows) return;
    shownRows.current = openRows;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    actionsRef.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }, [openRows]);

  const waitingToSync = isOffline || pendingSets.length > 0 || deleting > 0;
  const totalLogged = confirmedSets.length + pendingSets.length;

  return (
    <main className="flex flex-1 flex-col">
      {/* Deep-green active session header */}
      <header className="rounded-b-sheet bg-deep px-gutter pt-[calc(env(safe-area-inset-top)+12px)] pb-5 text-white">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            aria-label="Minimise session"
            className="grid size-10 place-items-center rounded-full bg-white/12 text-white transition-transform active:scale-95"
          >
            <ChevronDown className="size-[18px]" strokeWidth={2.4} />
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-4 py-2 text-[15px] font-bold tabular-nums">
              <span
                aria-hidden
                className="size-2.5 rounded-full bg-lime animate-breathe motion-reduce:animate-none"
              />
              <SessionTimer startedAt={session.startedAt} initialNow={initialNow} />
            </span>
            {totalLogged > 0 ? (
              <button
                type="button"
                disabled={finishing || waitingToSync}
                onClick={handleFinish}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/14 px-3.5 text-[14px] font-bold text-white transition-transform active:scale-95 disabled:opacity-50"
              >
                <Check className="size-[15px]" strokeWidth={2.6} aria-hidden />
                Finish
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="h-10 rounded-full bg-white/12 px-3.5 text-[14px] font-bold text-white transition-transform active:scale-95"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        <h1 className="mt-4 text-session text-white">{SPLIT_LABEL[session.split]}</h1>
        <p className="mt-1.5 text-[15px] font-medium text-on-deep tabular-nums">
          {items.length} {items.length === 1 ? "exercise" : "exercises"}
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

          const doneEx = exSets.length >= ex.targetSets;

          return (
            <div key={ex.id}>
              {showHeading && (
                <p className="mt-5 mb-1 text-eyebrow text-muted-foreground uppercase">{heading}</p>
              )}
              <section
                className={cn(
                  "mt-3 overflow-hidden rounded-card border bg-card transition-colors",
                  isOpen ? "border-lime-line" : "border-hair",
                )}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : ex.id)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[17px] font-bold tracking-[-0.02em]">
                      {doneEx && (
                        <span
                          aria-hidden
                          className="grid size-5 flex-none place-items-center rounded-full bg-lime text-on-lime"
                        >
                          <Check className="size-3" strokeWidth={3} />
                        </span>
                      )}
                      <span className="truncate">{ex.name}</span>
                    </div>
                    <div className="mt-0.5 text-[14px] font-medium text-muted-foreground tabular-nums">
                      {exSets.length > 0
                        ? `${exSets.length}/${ex.targetSets} sets`
                        : formatTarget(ex, unit)}
                    </div>
                  </div>
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-8 flex-none place-items-center rounded-full transition-all duration-200",
                      isOpen ? "rotate-180 bg-lime-tint text-green" : "bg-chip text-green",
                    )}
                  >
                    <ChevronDown className="size-4" strokeWidth={2.4} />
                  </span>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 max-[339px]:px-4">
                    {/* Logged sets */}
                    <div className="mb-4 border-t border-hair">
                      {exSets.map((st, idx) => {
                        const main =
                          st.weightKg !== null
                            ? `${st.reps} × ${formatWeight(st.weightKg, unit)}`
                            : `${st.reps} reps`;
                        const restLabel = formatRestMinutes(st.restSeconds);
                        return (
                          <div
                            key={st.key}
                            className={cn(
                              "flex min-h-[48px] items-center gap-2 border-b border-hair py-0.5",
                              st.key === lastAnimatedKey && "animate-slide motion-reduce:animate-none",
                            )}
                          >
                            <span className="grid size-6 flex-none place-items-center rounded-full bg-chip text-[12px] font-bold text-muted-foreground tabular-nums">
                              {idx + 1}
                            </span>
                            <span className="ml-1 flex-1 text-[16px] font-bold tracking-[-0.01em] whitespace-nowrap tabular-nums">
                              {main}
                            </span>
                            <span className="flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5 text-[13px] font-semibold text-muted-foreground tabular-nums">
                              {st.toFailure && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-lime-tint px-2 py-0.5 text-[11px] font-bold text-green">
                                  <Zap className="size-3" strokeWidth={2.2} aria-hidden />
                                  Failure
                                </span>
                              )}
                              {restLabel && (
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="size-3" strokeWidth={2} aria-hidden />
                                  {restLabel.replace(" min rest", "m")}
                                </span>
                              )}
                              {st.pending && <span>{isOffline ? "sync…" : "saving…"}</span>}
                            </span>
                            {st.id !== null && <DeleteSetButton number={idx + 1} onDelete={() => handleDeleteSet(st.id!)} />}
                          </div>
                        );
                      })}
                    </div>

                    {/* Next set header + target */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-eyebrow text-muted-foreground uppercase">
                        Set {exSets.length + 1}
                      </span>
                      <span className="text-eyebrow text-green-soft uppercase tabular-nums">
                        Target {formatTarget(ex, unit)}
                      </span>
                    </div>

                    {/* Reps stepper (flat tonal well, no double border) */}
                    <div className="mt-2 flex items-center rounded-field bg-field py-2 pr-3 pl-4 max-[379px]:pr-2 max-[379px]:pl-3">
                      <span className="inline-flex flex-1 items-center gap-2 text-[15px] font-semibold text-ink-soft">
                        <Repeat className="size-4 text-muted-foreground max-[379px]:hidden" strokeWidth={2} aria-hidden />
                        Reps
                      </span>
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
                        className="w-[102px] text-center text-[28px] leading-none font-extrabold tracking-[-0.03em] tabular-nums max-[379px]:w-[100px] max-[379px]:text-[26px] max-[339px]:w-[84px] max-[339px]:text-[22px]"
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
                      <div className="mt-2 flex items-center rounded-field bg-field py-2 pr-3 pl-4 max-[379px]:pr-2 max-[379px]:pl-3">
                        <span className="inline-flex flex-1 items-center gap-2 text-[15px] font-semibold text-ink-soft">
                          <Dumbbell className="size-4 text-muted-foreground max-[379px]:hidden" strokeWidth={2} aria-hidden />
                          Weight
                        </span>
                        <StepperButton
                          label="Less weight"
                          onClick={() => {
                            const currentKg = parseWeightKg(draft.weightText, draft.weightKg);
                            const nextKg = round2(clamp((currentKg ?? 0) - ex.weightStepKg, SET_LIMITS.kg));
                            updateDraft(ex.id, (prev) => ({
                              ...prev,
                              weightKg: nextKg,
                              weightText: toWeightText(nextKg, unit),
                            }));
                          }}
                        >
                          <Minus />
                        </StepperButton>
                        {/* The field is as wide as its number, so the unit stays next to it;
                            tapping anywhere here edits it. */}
                        <label className="flex w-[102px] items-baseline justify-center gap-0.5 max-[379px]:w-[100px] max-[339px]:w-[84px]">
                          <input
                            aria-label={`Weight in ${unit}`}
                            inputMode="decimal"
                            placeholder="–"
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
                            className="w-20 max-w-20 min-w-0 supports-[field-sizing:content]:field-sizing-content supports-[field-sizing:content]:w-auto bg-transparent text-center text-[28px] leading-none font-extrabold tracking-[-0.03em] tabular-nums outline-none max-[379px]:text-[26px] max-[339px]:text-[22px]"
                          />
                          <span className="text-[14px] font-bold text-muted-foreground">{unit}</span>
                        </label>
                        <StepperButton
                          label="More weight"
                          onClick={() => {
                            const currentKg = parseWeightKg(draft.weightText, draft.weightKg);
                            const nextKg = round2(clamp((currentKg ?? 0) + ex.weightStepKg, SET_LIMITS.kg));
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

                    {/* Compact Rest (min) + To-failure side-by-side row (stacks <350px) */}
                    <div className="mt-3 grid grid-cols-1 gap-2 min-[350px]:grid-cols-2">
                      <label className="flex h-[52px] min-w-0 items-center justify-between gap-2 rounded-field bg-field px-3">
                        <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold whitespace-nowrap text-ink-soft">
                          <Clock className="size-[15px] text-muted-foreground max-[379px]:hidden" strokeWidth={2} aria-hidden />
                          Rest
                        </span>
                        <span className="flex min-w-0 items-baseline gap-1">
                          <input
                            aria-label="Rest minutes"
                            inputMode="decimal"
                            value={draft.restText}
                            onChange={(e) =>
                              updateDraft(ex.id, (prev) => ({ ...prev, restText: e.target.value }))
                            }
                            className="min-h-[28px] w-10 border-0 bg-transparent text-right text-[18px] font-extrabold text-green tabular-nums outline-none"
                          />
                          <span className="text-[13px] font-semibold text-muted-foreground">m</span>
                        </span>
                      </label>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.toFailure}
                        onClick={() =>
                          updateDraft(ex.id, (prev) => ({ ...prev, toFailure: !prev.toFailure }))
                        }
                        className="flex h-[52px] min-w-0 items-center justify-between gap-2 rounded-field bg-field px-3 text-[14px] font-semibold text-ink-soft"
                      >
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <Zap className="size-[15px] text-muted-foreground max-[379px]:hidden" strokeWidth={2} aria-hidden />
                          Failure
                        </span>
                        <span
                          aria-hidden
                          className={cn(
                            "relative h-7 w-[46px] flex-none rounded-full transition-colors",
                            draft.toFailure ? "bg-lime" : "bg-border-strong",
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
                    </div>

                    {/* Repeat + Log Set */}
                    <div
                      ref={actionsRef}
                      className="mt-4 grid scroll-mb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+78px)] grid-cols-2 gap-3"
                    >
                      <Button
                        type="button"
                        disabled={exSets.length === 0}
                        onClick={() => handleRepeatLast(ex)}
                        className="h-logger rounded-full border border-lime-line bg-lime-tint px-3 text-[16px] font-bold text-green hover:bg-lime-tint/80 disabled:border-transparent disabled:bg-disabled disabled:text-muted-2 disabled:opacity-100"
                      >
                        <Repeat className="size-[17px]" strokeWidth={2} aria-hidden />
                        Repeat
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleLogDraft(ex)}
                        className="h-logger rounded-full bg-lime px-3 text-[16px] font-bold text-on-lime hover:bg-lime/90"
                      >
                        <Check className="size-[18px]" strokeWidth={2.6} aria-hidden />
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
          className="mt-3 flex h-[52px] w-full items-center justify-center gap-2 rounded-card border-[1.5px] border-dashed border-border-strong text-[15px] font-bold text-ink-soft transition-transform active:scale-[0.98]"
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
          className="mt-5 h-primary w-full rounded-full bg-deep text-row font-bold text-white hover:bg-deep/90 disabled:bg-disabled disabled:text-muted-2 disabled:opacity-100"
        >
          <Check className="size-[18px]" strokeWidth={2.6} aria-hidden />
          {finishing
            ? "Finishing…"
            : waitingToSync
              ? "Waiting to sync…"
              : "Finish Session"}
        </Button>
        <button
          type="button"
          disabled={finishing}
          onClick={() => setCancelOpen(true)}
          className="mt-2 h-12 w-full rounded-full text-[15px] font-bold text-destructive disabled:opacity-50"
        >
          Cancel session
        </button>
      </div>

      <AddExerciseSheet
        open={addOpen}
        onOpenChange={setAddOpen}
        existingIds={new Set(items.map((i) => i.exerciseId))}
        exercises={exercises}
        unit={unit}
        split={session.split}
        description="Added to this session."
        emptyMessage="Every exercise is already in this session."
        pending={addingEx}
        error={addError}
        onSelect={handleAddExercise}
      />

      <Drawer
        open={cancelOpen}
        onOpenChange={(open) => {
          setCancelOpen(open);
          if (!open) setCancelError(null);
        }}
      >
        <DrawerContent>
          <div className="px-gutter pb-[calc(env(safe-area-inset-bottom)+28px)]">
            <DrawerTitle className="text-sheet font-extrabold">Cancel this session?</DrawerTitle>
            <DrawerDescription className="mt-1.5 mb-5 text-[16px] font-medium text-muted-foreground">
              {totalLogged > 0
                ? `${totalLogged} logged ${totalLogged === 1 ? "set" : "sets"} will be deleted. This can't be undone.`
                : "Nothing is logged yet."}
            </DrawerDescription>
            {cancelError && (
              <p role="alert" className="mb-3 text-meta text-destructive">
                {cancelError}
              </p>
            )}
            <Button
              type="button"
              disabled={cancelling || finishing || waitingToSync}
              onClick={handleCancel}
              className="h-primary w-full rounded-full bg-danger-solid text-row font-bold text-white hover:bg-danger-solid/90 disabled:bg-disabled disabled:text-muted-2 disabled:opacity-100"
            >
              {cancelling ? "Cancelling…" : waitingToSync ? "Waiting to sync…" : "Cancel session"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelOpen(false)}
              className="mt-3 h-primary w-full rounded-full border-hair bg-card text-row font-bold text-green"
            >
              Keep training
            </Button>
          </div>
        </DrawerContent>
      </Drawer>
    </main>
  );
}

/** First tap asks "Delete?" for three seconds, the second deletes. */
function DeleteSetButton({ number, onDelete }: { number: number; onDelete: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <button
      type="button"
      aria-label={armed ? `Tap again to delete set ${number}` : `Delete set ${number}`}
      onClick={() => (armed ? onDelete() : setArmed(true))}
      className={cn(
        "-mr-2.5 inline-flex h-11 min-w-10 flex-none items-center justify-center gap-1 rounded-full text-[13px] font-bold",
        armed ? "bg-danger-tint px-3 text-destructive" : "text-muted-foreground",
      )}
    >
      <Trash2 className="size-4" strokeWidth={2} aria-hidden />
      {armed && "Delete?"}
    </button>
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
      className="grid size-11 flex-none place-items-center rounded-full border border-hair bg-card text-green active:scale-95 [&_svg]:size-[18px] [&_svg]:stroke-[2.4]"
    >
      {children}
    </button>
  );
}
