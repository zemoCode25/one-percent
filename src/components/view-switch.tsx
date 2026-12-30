import { cn } from "@/lib/utils";

/** Switches what's shown (a calendar view, a chart's range). Neutral: lime is for choices that are saved. */
export function ViewSwitch<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-1 rounded-full bg-field p-1", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-[38px] flex-1 rounded-full text-[14px] font-semibold text-muted-foreground transition-colors",
            value === option.value && "bg-thumb font-bold text-green shadow-[0_1px_3px_rgb(var(--shade)/.1)]",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
