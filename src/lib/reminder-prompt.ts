// What to say after something with a reminder is saved, shown by
// ReminderPrompt in the tabs layout: the sheet that saved it is closing, and
// the screen may change. Client only.
import { useSyncExternalStore } from "react";
import { readPushState, shouldAskForPush, type PushState } from "./push-client";

export type Prompt = "failed" | Exclude<PushState, "on">;

let prompt: Prompt | null = null;
const listeners = new Set<() => void>();

export function setPrompt(next: Prompt | null) {
  prompt = next;
  for (const notify of listeners) notify();
}

export const usePrompt = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => prompt,
    () => null,
  );

/** Lets the sheet that saved it slide away first. */
const SHEET_MS = 500;

export async function afterReminderSave(reminders: number[], failed: boolean | undefined): Promise<void> {
  if (reminders.length === 0) return;
  let next: Prompt | null = failed ? "failed" : null;
  if (!next) {
    const state = await readPushState();
    if (state !== "on" && shouldAskForPush()) next = state;
  }
  if (next) setTimeout(() => setPrompt(next), SHEET_MS);
}
