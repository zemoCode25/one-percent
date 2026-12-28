"use client";

import { ArrowDown, ArrowUp, ChevronRight, Plus, X } from "lucide-react";
import { useState, useTransition } from "react";
import { DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import {
  SPLIT_LABEL,
  SPLITS,
  formatTarget,
  sectionHeading,
  type ExerciseInfo,
  type Split,
  type WeightUnit,
} from "@/lib/training";
import { cn } from "@/lib/utils";
import { CloseButton } from "./close-button";
import { CreateExerciseButton, NewExerciseView } from "./new-exercise";
import { updateProgram } from "./settings-actions";

type Common = {
  split: Split;
  ids: number[];
  byId: Map<number, ExerciseInfo>;
  unit: WeightUnit;
};

/** Saves a split's whole list; returns an error message or null. */
async function save(split: Split, ids: number[]): Promise<string | null> {
  try {
    const result = await updateProgram(split, ids);
    return result.ok ? null : result.error;
  } catch {
    return "No connection. The change wasn't saved.";
  }
}

// Program editor (DESIGN.md §06): a split's permanent list, for any split
// whatever today is. Tap a row for its target; Edit gives ↑ ↓ and remove.
// Every change saves straight away and applies to every future session.
export function ProgramEditor({
  split,
  ids: savedIds,
  byId,
  unit,
  todaySplit,
  onBack,
  onSwitch,
  onAdd,
  onTarget,
}: Common & {
  todaySplit: Split | null;
  onBack: () => void;
  onSwitch: (split: Split) => void;
  onAdd: () => void;
  /** Opens a row's target sheet; without it rows are plain text. */
  onTarget?: (id: number) => void;
}) {
  const [ids, setIds] = useState(savedIds);
  const [edit, setEdit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Follow the saved list when it changes underneath (a revalidation after a
  // save, or another device), but not mid-save, so quick taps don't flicker.
  const savedKey = savedIds.join();
  const [seenKey, setSeenKey] = useState(savedKey);
  if (savedKey !== seenKey && !pending) {
    setSeenKey(savedKey);
    setIds(savedIds);
  }
  const other: Split = split === "upper" ? "lower" : "upper";

  function change(next: number[]) {
    const before = ids;
    setIds(next);
    setError(null);
    startTransition(async () => {
      const failed = await save(split, next);
      if (failed) {
        setIds(before);
        setError(failed);
      }
    });
  }

  function move(index: number, by: -1 | 1) {
    const next = [...ids];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    change(next);
  }

  const headings = ids.map((id) => {
    const ex = byId.get(id);
    return ex ? sectionHeading(ex, split) : null;
  });

  return (
    <>
      <div className="flex items-center justify-between">
        <p className="text-eyebrow text-muted-foreground uppercase">Program</p>
        <CloseButton label="Back to settings" onClick={onBack} />
      </div>
      <div className="mt-2.5 flex items-end justify-between">
        <DrawerTitle className="text-sheet font-extrabold">{SPLIT_LABEL[split]}</DrawerTitle>
        <button
          type="button"
          onClick={() => onSwitch(other)}
          className="flex items-center gap-0.5 px-0.5 py-1.5 text-[15px] font-bold text-green-soft"
        >
          Edit {SPLIT_LABEL[other]} <ChevronRight className="size-3.5" strokeWidth={2.2} />
        </button>
      </div>
      <DrawerDescription className="mt-1.5 text-[16px] font-medium text-muted-foreground">
        Every future {SPLIT_LABEL[split]} day uses this list
        {todaySplit === split ? ", today included unless you've changed today's plan" : ""}. To change
        just today, use Today&apos;s plan on Train.
      </DrawerDescription>

      <div className="mt-[22px] mb-3 flex items-center justify-between">
        <p className="text-eyebrow text-muted-foreground uppercase">
          {ids.length} {ids.length === 1 ? "exercise" : "exercises"}
        </p>
        <button
          type="button"
          onClick={() => setEdit((v) => !v)}
          aria-pressed={edit}
          className="px-0.5 py-1.5 text-[15px] font-bold text-green-soft"
        >
          {edit ? "Done" : "Edit"}
        </button>
      </div>

      <div className="rounded-card border border-hair bg-card px-[18px]">
        {ids.length === 0 && (
          <p className="py-[14px] text-[14px] font-medium text-muted-foreground">No exercises. Add one below.</p>
        )}
        {ids.map((id, index) => {
          const ex = byId.get(id);
          if (!ex) return null;
          const heading = headings[index];
          const showHeading = heading !== null && heading !== headings[index - 1];
          const body = (
            <span className="min-w-0">
              <span className="block text-[17px] font-bold tracking-[-0.02em]">{ex.name}</span>
              <span className="mt-0.5 block text-[14px] font-medium text-muted-foreground">
                Target {formatTarget(ex, unit)}
              </span>
            </span>
          );
          const rowClass = cn(
            "flex w-full items-center justify-between gap-3 py-[14px] text-left",
            index > 0 && !showHeading && "border-t border-hair",
          );
          return (
            <div key={id}>
              {showHeading && (
                <p className="pt-4 pb-0.5 text-eyebrow text-muted-foreground uppercase">
                  {heading}
                </p>
              )}
              {edit ? (
                <div className={rowClass}>
                  {body}
                  <span className="flex flex-none gap-1.5">
                    <RoundButton label={`Move ${ex.name} up`} disabled={index === 0} onClick={() => move(index, -1)}>
                      <ArrowUp />
                    </RoundButton>
                    <RoundButton
                      label={`Move ${ex.name} down`}
                      disabled={index === ids.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown />
                    </RoundButton>
                    <RoundButton
                      label={`Remove ${ex.name} from ${SPLIT_LABEL[split]}`}
                      onClick={() => change(ids.filter((x) => x !== id))}
                    >
                      <X />
                    </RoundButton>
                  </span>
                </div>
              ) : !onTarget ? (
                <div className={rowClass}>{body}</div>
              ) : (
                <button type="button" className={rowClass} onClick={() => onTarget(id)}>
                  {body}
                  <ChevronRight className="size-[18px] flex-none text-muted-2" strokeWidth={2.2} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-meta text-destructive">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={onAdd}
        className="mt-3.5 flex h-[60px] w-full items-center justify-center gap-2 rounded-card border-[1.5px] border-dashed border-border-strong text-[16px] font-bold text-ink-soft"
      >
        <Plus className="size-[18px]" strokeWidth={2.2} />
        Add to {SPLIT_LABEL[split]}
      </button>
    </>
  );
}

function RoundButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-[34px] place-items-center rounded-full border border-hair bg-card text-green disabled:opacity-35 [&_svg]:size-3.5 [&_svg]:stroke-[2.4]"
    >
      {children}
    </button>
  );
}

// "Add to Upper": every exercise not already in the split, grouped by its
// home split. Picking or creating one appends it and goes back to the editor.
export function AddExerciseView({
  split,
  ids,
  exercises,
  unit,
  onBack,
}: Omit<Common, "byId"> & { exercises: ExerciseInfo[]; onBack: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, startTransition] = useTransition();
  const have = new Set(ids);
  const rest = exercises.filter((e) => !have.has(e.id));

  function add(id: number) {
    setError(null);
    startTransition(async () => {
      const failed = await save(split, [...ids, id]);
      if (failed) setError(failed);
      else onBack();
    });
  }

  if (creating) {
    return (
      <NewExerciseView
        split={split}
        unit={unit}
        description={`Saved to your exercises. Added to every future ${SPLIT_LABEL[split]} day.`}
        onBack={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          add(id);
        }}
      />
    );
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <DrawerTitle className="text-sheet font-extrabold">Add to {SPLIT_LABEL[split]}</DrawerTitle>
        <CloseButton label="Back to the program" onClick={onBack} />
      </div>
      <DrawerDescription className="mt-1.5 mb-1.5 text-[16px] font-medium text-muted-foreground">
        Added to every future {SPLIT_LABEL[split]} day.
      </DrawerDescription>
      {error && (
        <p role="alert" className="mt-2 text-meta text-destructive">
          {error}
        </p>
      )}
      <CreateExerciseButton disabled={pending} onClick={() => setCreating(true)} />
      {rest.length === 0 && (
        <p className="mt-4 text-[16px] font-medium text-muted-foreground">
          Every exercise is already in {SPLIT_LABEL[split]}.
        </p>
      )}
      {SPLITS.map((group) => {
        const list = rest.filter((e) => e.group === group);
        if (list.length === 0) return null;
        return (
          <div key={group}>
            <p className="mt-[22px] mb-1 text-eyebrow text-muted-foreground uppercase">{SPLIT_LABEL[group]}</p>
            {list.map((e) => (
              <button
                key={e.id}
                type="button"
                disabled={pending}
                onClick={() => add(e.id)}
                aria-label={`Add ${e.name}`}
                className="flex w-full items-center justify-between border-b border-hair py-[14px] text-left text-[16px] font-semibold disabled:opacity-60"
              >
                <span>
                  {e.name}
                  <span className="block text-[12px] font-semibold text-muted-foreground">
                    Target {formatTarget(e, unit)}
                  </span>
                </span>
                <Plus className="size-[18px]" strokeWidth={2.2} />
              </button>
            ))}
          </div>
        );
      })}
    </>
  );
}
