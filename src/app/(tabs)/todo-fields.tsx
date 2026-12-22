"use client";

import { Briefcase, Folder, Heart, Plus, Tag, User } from "lucide-react";
import { useState } from "react";
import {
  CATEGORY_ICON_COLOR,
  PRIORITY_LABEL,
  PRIORITY_STYLES,
  categoryToneOf,
} from "@/lib/task-style";
import { DEFAULT_CATEGORIES, LIMITS, PRIORITIES, type Priority } from "@/lib/todo-input";
import { cn } from "@/lib/utils";

/** Icon matched to default categories (fallback: Tag for custom categories). */
export function CategoryIcon({
  category,
  className = "size-3.5",
  strokeWidth = 2.1,
}: {
  category: string | null;
  className?: string;
  strokeWidth?: number;
}) {
  const key = category?.trim().toLowerCase();
  if (key === "work") return <Briefcase className={className} strokeWidth={strokeWidth} aria-hidden />;
  if (key === "personal") return <User className={className} strokeWidth={strokeWidth} aria-hidden />;
  if (key === "health") return <Heart className={className} strokeWidth={strokeWidth} aria-hidden />;
  if (key === "admin") return <Folder className={className} strokeWidth={strokeWidth} aria-hidden />;
  return <Tag className={className} strokeWidth={strokeWidth} aria-hidden />;
}

/** Category chips (radio group) with tinted icons + dashed "+" for a custom category. */
export function CategoryPicker({
  value,
  onChange,
  name = "category",
  small,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  name?: string;
  small?: boolean;
}) {
  const [customOpen, setCustomOpen] = useState(false);
  const isCustom = value !== null && !(DEFAULT_CATEGORIES as readonly string[]).includes(value);

  return (
    <>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
        {DEFAULT_CATEGORIES.map((c) => {
          const active = value === c;
          const tone = categoryToneOf(c);
          return (
            <Chip
              key={c}
              small={small}
              on={active}
              onClick={() => onChange(active ? null : c)}
              className={cn("inline-flex items-center gap-1.5", small ? "pr-3 pl-2.5" : "pr-3.5 pl-3")}
            >
              <CategoryIcon
                category={c}
                className={cn(small ? "size-3.5" : "size-[15px]", active ? "text-green" : CATEGORY_ICON_COLOR[tone])}
              />
              {c}
            </Chip>
          );
        })}
        {isCustom && !customOpen && (
          <Chip
            small={small}
            on
            onClick={() => onChange(null)}
            className={cn("inline-flex items-center gap-1.5", small ? "pr-3 pl-2.5" : "pr-3.5 pl-3")}
          >
            <CategoryIcon category={value} className={cn(small ? "size-3.5" : "size-[15px]", "text-green")} />
            {value}
          </Chip>
        )}
        <button
          type="button"
          aria-label="New category"
          aria-expanded={customOpen}
          onClick={() => setCustomOpen((v) => !v)}
          className={cn(
            "grid place-items-center rounded-full border border-dashed border-border-strong bg-card text-ink-soft transition-transform active:scale-95",
            small ? "size-10" : "size-11",
          )}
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

/** Low / Medium / High with semantic pastel indicator dots & active tints. */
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
      <div className="flex gap-1 rounded-full bg-field p-1" role="radiogroup" aria-label="Priority">
        {PRIORITIES.map((p) => {
          const active = value === p;
          const st = PRIORITY_STYLES[p];
          return (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(p)}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 rounded-full font-semibold text-muted-foreground transition-colors",
                size === "md" ? "h-11 text-[15px]" : "h-10 text-[14px]",
                active && cn("font-bold", st.segActive),
              )}
            >
              <span aria-hidden className={cn("size-[7px] flex-none rounded-full", st.dot)} />
              {PRIORITY_LABEL[p]}
            </button>
          );
        })}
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
  className,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
  small?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={cn(
        "rounded-full border font-semibold transition-all active:scale-95",
        small ? "h-10 px-3.5 text-[14px]" : "h-11 px-4 text-[15px]",
        on ? "border-lime bg-lime font-bold text-green" : "border-border-strong bg-card text-ink-soft",
        className,
      )}
    >
      {children}
    </button>
  );
}
