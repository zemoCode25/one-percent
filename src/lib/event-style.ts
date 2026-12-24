// Event tint classes, spelled out so Tailwind can find them.
import type { EventColor } from "./calendar";

export const EVENT_FILL: Record<EventColor, string> = {
  sage: "bg-event-sage",
  stone: "bg-event-stone",
  sand: "bg-event-sand",
  mist: "bg-event-mist",
};

/** Deeper versions, for the thin bars in lists. */
export const EVENT_BAR: Record<EventColor, string> = {
  sage: "bg-event-sage-bar",
  stone: "bg-event-stone-bar",
  sand: "bg-event-sand-bar",
  mist: "bg-event-mist-bar",
};

export const EVENT_COLOR_LABEL: Record<EventColor, string> = {
  sage: "Sage",
  stone: "Stone",
  sand: "Sand",
  mist: "Mist",
};
