import { cn } from "@/lib/utils";

/** A full-width on/off row (design/app.css `.toggle`). */
export function ToggleRow({
  label,
  hint,
  on,
  onToggle,
  disabled,
  className,
}: {
  label: string;
  /** A second line, smaller. */
  hint?: string;
  on: boolean;
  onToggle: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      disabled={disabled}
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-field bg-field px-4 py-3 text-left text-[15px] font-semibold text-ink-soft",
        className,
      )}
    >
      <span>
        {label}
        {hint && <span className="mt-0.5 block text-[13px] font-medium text-muted-foreground">{hint}</span>}
      </span>
      <span
        aria-hidden
        className={cn(
          "relative h-7 w-[46px] flex-none rounded-full transition-colors after:absolute after:top-[3px] after:left-[3px] after:size-[22px] after:rounded-full after:bg-white after:shadow-[0_1px_2px_rgba(0,0,0,.15)] after:transition-transform",
          on ? "bg-lime after:translate-x-[18px]" : "bg-border-strong",
        )}
      />
    </button>
  );
}
