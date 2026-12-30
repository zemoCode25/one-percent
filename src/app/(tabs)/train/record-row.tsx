import type { PersonalRecord } from "@/lib/progress";
import { plural } from "@/lib/share-picture";
import type { WeightUnit } from "@/lib/training";

/** "+2.5 kg", or "+1 rep" when the weight stayed the same. */
function gainText(gain: NonNullable<PersonalRecord["gain"]>, unit: WeightUnit): string {
  return gain.weight > 0 ? `+${gain.weight} ${unit}` : `+${plural(gain.reps, "rep")}`;
}

/** An exercise's heaviest set ever, in a list. */
export function RecordRow({ record: r, unit }: { record: PersonalRecord; unit: WeightUnit }) {
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <span className="min-w-0">
        <span className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.015em]">
          <span className="min-w-0 truncate">{r.name}</span>
          {r.isNew && (
            <span className="shrink-0 rounded-full bg-lime px-2 py-0.5 text-[11.5px] font-bold text-on-lime">New</span>
          )}
        </span>
        <span className="mt-0.5 block text-[13px] font-medium text-muted-foreground tabular-nums">
          {r.label}
          {r.gain && ` · ${gainText(r.gain, unit)}`}
        </span>
      </span>
      <span className="shrink-0 text-[17px] font-extrabold tracking-[-0.02em] tabular-nums">
        {r.weight} {unit} <span className="font-semibold text-muted-foreground">× {r.reps}</span>
      </span>
    </li>
  );
}
