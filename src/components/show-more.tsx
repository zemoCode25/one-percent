/** The full-width text button that ends a shortened list. */
export function ShowMore({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-mb-2 flex h-11 w-full items-center justify-center border-t border-hair text-[15px] font-bold text-green-soft"
    >
      {children}
    </button>
  );
}
