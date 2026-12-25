// A task's times: a due time, a timeframe, both or neither. Pure; "HH:MM"
// strings, which compare in order as they are.

export type TaskTimes = {
  dueTime: string | null;
  /** The timeframe: both set, or both null. */
  startTime: string | null;
  endTime: string | null;
};

export const NO_TIMES: TaskTimes = { dueTime: null, startTime: null, endTime: null };

const LAST_MINUTE = 1439;
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
/** "09:05" → "9:05". */
const label = (t: string) => `${Number(t.slice(0, 2))}:${t.slice(3, 5)}`;

/** Why the times can't be saved, or null. */
export function taskTimeError({ dueTime, startTime, endTime }: TaskTimes): string | null {
  if (Boolean(startTime) !== Boolean(endTime)) return "Set both ends of the timeframe.";
  if (!startTime || !endTime) return null;
  if (endTime <= startTime) return "The end has to be after the start.";
  if (dueTime && dueTime < endTime) return "It's due before the timeframe ends.";
  return null;
}

/** "Due 17:00", "9:00–10:00", "9:00–10:00 · due 17:00", or null. */
export function taskTimeText({ dueTime, startTime, endTime }: TaskTimes): string | null {
  const frame = startTime && endTime ? `${label(startTime)}–${label(endTime)}` : null;
  if (!dueTime) return frame;
  return frame ? `${frame} · due ${label(dueTime)}` : `Due ${label(dueTime)}`;
}

/** Turns the due time on or off. Next to a timeframe it starts at the end of it. */
export function toggleDue(times: TaskTimes): TaskTimes {
  return { ...times, dueTime: times.dueTime ? null : times.endTime || "09:00" };
}

/**
 * Turns the timeframe on or off. It starts as the suggested hour if there is
 * one, else the hour before the due time, so the two always agree.
 */
export function toggleFrame(times: TaskTimes, suggested?: { start: string; end: string }): TaskTimes {
  if (times.startTime !== null) return { ...times, startTime: null, endTime: null };
  let start = 540;
  let end = 600;
  if (suggested) {
    start = minutes(suggested.start);
    end = minutes(suggested.end);
  } else if (times.dueTime) {
    start = Math.max(0, minutes(times.dueTime) - 60);
    end = Math.max(start + 15, minutes(times.dueTime));
  }
  const endTime = clock(end);
  return {
    startTime: clock(start),
    endTime,
    dueTime: times.dueTime && (suggested || times.dueTime < endTime) ? endTime : times.dueTime,
  };
}

/** Moving the start keeps the timeframe's length. */
export function moveFrameStart(times: TaskTimes, startTime: string): TaskTimes {
  if (!startTime || !times.startTime || !times.endTime) return { ...times, startTime };
  const length = Math.max(15, minutes(times.endTime) - minutes(times.startTime));
  return { ...times, startTime, endTime: clock(Math.min(LAST_MINUTE, minutes(startTime) + length)) };
}
