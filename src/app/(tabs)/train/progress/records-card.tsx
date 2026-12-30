import { Trophy } from "lucide-react";
import type { PersonalRecord } from "@/lib/progress";
import type { WeightUnit } from "@/lib/training";
import { RecordRow } from "../record-row";
import { SeeAll } from "./see-all";

// The latest personal records on Training progress (DESIGN.md §05); the rest are on Workout records.
export function RecordsCard({ records, count, unit }: { records: PersonalRecord[]; count: number; unit: WeightUnit }) {
  return (
    <section className="rounded-card border border-hair bg-card p-5" aria-labelledby="records-h">
      <h2 id="records-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
        <Trophy className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
        Personal records
      </h2>
      <ul className="mt-3 divide-y divide-hair border-t border-hair">
        {records.map((r) => (
          <RecordRow key={r.exerciseId} record={r} unit={unit} />
        ))}
      </ul>
      <SeeAll show="records" count={count} noun="personal records" />
    </section>
  );
}
