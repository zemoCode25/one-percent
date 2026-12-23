// Three figures in one card, at the top of a progress page (DESIGN.md §05, §14).
export function StatsRow({ items }: { items: { value: string | number; label: string }[] }) {
  return (
    <dl className="grid grid-cols-3 divide-x divide-hair rounded-card border border-hair bg-card">
      {items.map(({ value, label }) => (
        <div key={label} className="flex min-w-0 flex-col-reverse justify-end px-3 py-4 min-[375px]:px-4">
          <dt className="mt-0.5 text-[12.5px] font-semibold text-muted-foreground">{label}</dt>
          <dd className="text-[26px] leading-[1.1] font-extrabold tracking-[-0.03em] tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
