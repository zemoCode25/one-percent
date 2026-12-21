"use client";

import { Plus } from "lucide-react";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { SPLIT_LABEL, SPLITS, formatTarget, type ExerciseInfo, type WeightUnit } from "@/lib/training";
import { CloseButton } from "./close-button";

// Shared bottom sheet for picking an exercise to add to Today's plan or an
// active session (DESIGN.md §02 / §03). Lists every exercise not already in
// the current list, grouped by its home split (Upper / Lower).
export function AddExerciseSheet({
  open,
  onOpenChange,
  existingIds,
  exercises,
  unit,
  title = "Add exercise",
  description,
  emptyMessage,
  pending,
  error,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingIds: ReadonlySet<number>;
  exercises: ExerciseInfo[];
  unit: WeightUnit;
  title?: string;
  description: string;
  emptyMessage: string;
  pending?: boolean;
  error?: string | null;
  onSelect: (exerciseId: number) => void;
}) {
  const remaining = exercises.filter((e) => !existingIds.has(e.id));

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <div className="overflow-y-auto px-gutter pb-[calc(env(safe-area-inset-bottom)+28px)]">
          <div className="flex items-center justify-between">
            <DrawerTitle className="text-sheet font-extrabold">{title}</DrawerTitle>
            <CloseButton label="Close" onClick={() => onOpenChange(false)} />
          </div>
          <DrawerDescription className="mt-1.5 mb-1.5 text-[16px] font-medium text-muted-foreground">
            {description}
          </DrawerDescription>
          {error && (
            <p role="alert" className="mt-2 text-meta text-destructive">
              {error}
            </p>
          )}
          {remaining.length === 0 && (
            <p className="mt-4 text-[16px] font-medium text-muted-foreground">{emptyMessage}</p>
          )}
          {SPLITS.map((group) => {
            const list = remaining.filter((e) => e.group === group);
            if (list.length === 0) return null;
            return (
              <div key={group}>
                <p className="mt-[22px] mb-1 text-eyebrow text-muted-foreground uppercase">{SPLIT_LABEL[group]}</p>
                {list.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    disabled={pending}
                    onClick={() => onSelect(e.id)}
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
        </div>
      </DrawerContent>
    </Drawer>
  );
}
