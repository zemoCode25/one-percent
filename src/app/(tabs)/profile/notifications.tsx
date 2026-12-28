"use client";

import { ChevronRight } from "lucide-react";
import { useState, useTransition } from "react";
import { PUSH_HELP } from "@/components/reminder-prompt";
import { ToggleRow } from "@/components/toggle-row";
import {
  DEFAULT_REMINDERS,
  defaultReminder,
  disablePush,
  enablePush,
  setDefaultReminder,
  setWorkoutTimer,
  usePushState,
  workoutTimerOn,
} from "@/lib/push-client";
import type { Alerts } from "@/lib/user";
import { cn } from "@/lib/utils";
import { sendWorkout } from "@/lib/workout-notification";
import { sendTestPush, setAlert } from "../push-actions";

const HINT = { on: "This phone", off: "This phone", blocked: "Blocked", install: "Off", unsupported: "Off" };

const ALERTS = [
  { key: "bills", label: "Bills due", hint: "9:00 the day before and on the day, until paid" },
  { key: "streak", label: "Streak at risk", hint: "20:00 if you have no task or workout done yet" },
] as const;

// Notifications on Profile (DESIGN.md §12 and §18). All about this phone and
// kept on it, except the automatic ones, which are saved to the account.
export function Notifications({ userId, alerts: savedAlerts }: { userId: string; alerts: Alerts }) {
  const state = usePushState();
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [alerts, setAlerts] = useState(savedAlerts);
  const [busy, startTransition] = useTransition();
  const [, startSave] = useTransition();

  function toggle() {
    setMessage(null);
    startTransition(async () => {
      if (state === "on") return disablePush();
      const problem = await enablePush(userId);
      if (problem) setMessage({ error: true, text: problem });
    });
  }

  function switchAlert(key: keyof Alerts) {
    const on = !alerts[key];
    setMessage(null);
    setAlerts((a) => ({ ...a, [key]: on }));
    startSave(async () => {
      let error: string | null = null;
      try {
        const result = await setAlert(key, on);
        if (!result.ok) error = result.error;
      } catch {
        error = "No connection. The change wasn't saved.";
      }
      if (error === null) return;
      setAlerts((a) => ({ ...a, [key]: !on }));
      setMessage({ error: true, text: error });
    });
  }

  function test() {
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await sendTestPush();
        setMessage(result.ok ? { error: false, text: "Sent. It can take a few seconds." } : { error: true, text: result.error });
      } catch {
        setMessage({ error: true, text: "No connection. It wasn't sent." });
      }
    });
  }

  return (
    <section className="mt-cards rounded-card border border-hair bg-card p-5">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-[16px] font-bold">Notifications</h2>
        <span className="text-[13px] font-medium text-muted-foreground">{state ? HINT[state] : "This phone"}</span>
      </div>
      {state === "blocked" || state === "install" || state === "unsupported" ? (
        <p className="text-[14px] font-medium text-muted-foreground">{PUSH_HELP[state].text}</p>
      ) : (
        <>
          <ToggleRow label="Reminders and rest alerts" on={state === "on"} onToggle={toggle} disabled={busy || state === null} />
          {state === "on" && (
            <PhoneSettings onTest={test} busy={busy}>
              <p className="mt-5 mb-2 text-eyebrow text-muted-foreground uppercase">Automatic, on all your phones</p>
              {ALERTS.map(({ key, label, hint }) => (
                <ToggleRow
                  key={key}
                  label={label}
                  hint={hint}
                  on={alerts[key]}
                  onToggle={() => switchAlert(key)}
                  className={key === "bills" ? undefined : "mt-3"}
                />
              ))}
            </PhoneSettings>
          )}
        </>
      )}
      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={cn("mt-3 text-meta", message.error ? "text-destructive" : "text-muted-foreground")}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}

function PhoneSettings({ onTest, busy, children }: { onTest: () => void; busy: boolean; children: React.ReactNode }) {
  const [timer, setTimer] = useState(workoutTimerOn);
  const [reminder, setReminder] = useState(defaultReminder);
  return (
    <>
      <ToggleRow
        label="Timer while training"
        on={timer}
        onToggle={() => {
          setWorkoutTimer(!timer);
          if (timer) sendWorkout(null).catch(() => {});
          setTimer(!timer);
        }}
        className="mt-3"
      />
      {children}
      <p className="mt-5 mb-2 text-eyebrow text-muted-foreground uppercase">Default reminder for new events</p>
      <div role="radiogroup" aria-label="Default reminder for new events" className="flex gap-1 rounded-full bg-field p-[5px]">
        {DEFAULT_REMINDERS.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={reminder === m}
            onClick={() => {
              setDefaultReminder(m);
              setReminder(m);
            }}
            className={cn(
              "h-[38px] flex-1 rounded-full text-[14px] font-semibold text-muted-foreground transition-colors",
              reminder === m && "bg-lime font-bold text-on-lime",
            )}
          >
            {m === null ? "None" : `${m} min`}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onTest}
        disabled={busy}
        className="mt-3 -mb-2 flex min-h-11 w-full items-center justify-between text-[15px] font-bold text-green-soft"
      >
        Send test notification
        <ChevronRight className="size-[18px]" strokeWidth={2.2} aria-hidden />
      </button>
    </>
  );
}
