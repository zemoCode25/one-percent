// Bills are tasks in the Bills category, with an optional amount. Pure.

export const BILLS = "Bills";
const CURRENCY = "₱";
export const MAX_AMOUNT = 99_999_999.99;

export function isBill(category: string | null): boolean {
  return category?.trim().toLowerCase() === BILLS.toLowerCase();
}

/** A bill whose day has passed unpaid. */
export function isLate(t: { category: string | null; dueDate: string | null; done: boolean }, today: string): boolean {
  return isBill(t.category) && !t.done && t.dueDate !== null && t.dueDate < today;
}

/** 1699 → "₱1,699"; 1899.5 → "₱1,899.50". */
export function formatMoney(amount: number): string {
  return (
    CURRENCY +
    amount.toLocaleString("en-US", { minimumFractionDigits: amount % 1 ? 2 : 0, maximumFractionDigits: 2 })
  );
}

/** Typed amount → number; null when empty, undefined when it isn't one. */
export function parseAmount(raw: string): number | null | undefined {
  const text = raw.replace(/[,\s₱]/g, "");
  if (!text) return null;
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(text)) return undefined;
  const amount = Number(text);
  if (amount > MAX_AMOUNT) return undefined;
  return amount > 0 ? amount : null;
}
