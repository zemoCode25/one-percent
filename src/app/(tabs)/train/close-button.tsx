import { X } from "lucide-react";

/** The round ✕ in a sheet's header (DESIGN.md: 40px, chip fill). */
export function CloseButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-10 flex-none place-items-center rounded-full bg-chip text-green"
    >
      <X className="size-[18px]" strokeWidth={2.4} />
    </button>
  );
}
