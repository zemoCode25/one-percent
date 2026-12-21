"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { DEFAULT_CATEGORIES, LIMITS, PRIORITIES, type Priority } from "@/lib/todo-input";
import { cn } from "@/lib/utils";

// Form fields shared by the Add Todo sheet and the task details sheet, so
// both look and behave the same. Each renders a hidden input with the field's
// name, so the surrounding <form> posts it to the Server Action.

/** Category chips (radio group) plus a dashed "+" for a custom category. */
export function CategoryPicker({
  value,
  onChange,
  name = "category",
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  name?: string;
}) {
  const [customOpen, setCustomOpen] = useState(false);
  const isCustom = value !== null && !(DEFAULT_CATEGORIES as readonly string[]).includes(value);

  return (
    <>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
        {DEFAULT_CATEGORIES.map((c) => (
          <Chip key={c} on={value === c} onClick={() => onChange(value === c ? null : c)}>
            {c}
          </Chip>
        ))}
        {isCustom && !customOpen && (
          <Chip on onClick={() => onChange(null)}>
            {value}
          </Chip>
        )}
        <button
          type="button"
          aria-label="New category"
          aria-expanded={customOpen}
          onClick={() => setCustomOpen((v) => !v)}
          className="grid size-11 place-items-center rounded-full border border-dashed border-[#DFE1D8] bg-card text-[#55594F]"
        >
          <Plus className="size-4" strokeWidth={2.2} />
        </button>
      </div>
      {customOpen && (
        <input
          aria-label="Custom category"
          placeholder="Category name"
          maxLength={LIMITS.category}
          autoFocus
          value={isCustom ? (value ?? "") : ""}
          onChange={(e) => onChange(e.target.value.trim() ? e.target.value : null)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              setCustomOpen(false);
            }
          }}
          onBlur={() => setCustomOpen(false)}
          className="mt-2.5 h-12 w-full rounded-field bg-field px-4 text-[16px] font-semibold outline-none"
        />
      )}
      <input type="hidden" name={name} value={value ?? ""} />
    </>
  );
}

/** Low / Medium / High with a white thumb (an attribute, so no lime). */
export function PrioritySegment({
  value,
  onChange,
  size = "md",
  name = "priority",
}: {
  value: Priority;
  onChange: (value: Priority) => void;
  size?: "sm" | "md";
  name?: string;
}) {
  return (
    <>
      <div className="flex gap-1 rounded-full bg-field p-[5px]" role="radiogroup" aria-label="Priority">
        {PRIORITIES.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={value === p}
            onClick={() => onChange(p)}
            className={cn(
              "flex-1 rounded-full font-semibold text-muted-foreground capitalize transition-colors",
              size === "md" ? "h-11 text-[16px]" : "h-[38px] text-[14px]",
              value === p && "bg-card font-bold text-green shadow-[0_1px_3px_rgba(22,51,0,.1)]",
            )}
          >
            {p}
          </button>
        ))}
      </div>
      <input type="hidden" name={name} value={value} />
    </>
  );
}

export function Chip({
  on,
  onClick,
  children,
  small,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={cn(
        "rounded-full border font-semibold transition-colors",
        small ? "h-9 px-3.5 text-[14px]" : "h-11 px-[18px] text-[16px]",
        on ? "border-lime bg-lime font-bold text-green" : "border-[#DFE1D8] bg-card text-[#55594F]",
      )}
    >
      {children}
    </button>
  );
}
