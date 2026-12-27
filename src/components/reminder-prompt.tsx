"use client";

import { X } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { enablePush, usePushState } from "@/lib/push-client";
import { setPrompt, usePrompt, type Prompt } from "@/lib/reminder-prompt";

/** Shown here and in Profile → Notifications. */
export const PUSH_HELP: Record<Prompt, { title: string; text: string }> = {
  off: {
    title: "Get reminders on this phone?",
    text: "Your reminder is saved. Turn on notifications so it can reach you when the app is closed.",
  },
  install: {
    title: "Add the app to your Home Screen",
    text: "iPhones only allow notifications from an installed app. In Safari, tap Share, then Add to Home Screen, and open it from there.",
  },
  blocked: {
    title: "Notifications are blocked",
    text: "Your phone is blocking notifications from this app. Allow them in the phone’s settings, then come back.",
  },
  unsupported: {
    title: "No notifications here",
    text: "This browser can’t show notifications from the app. Your reminders still reach phones where they’re turned on.",
  },
  failed: {
    title: "The reminder may not arrive",
    text: "It’s saved, but the reminder couldn’t be scheduled. The app tries again overnight, so only one due before then is missed.",
  },
};

// Asks about notifications after the first save with a reminder, from a button:
// browsers ignore the question otherwise, and a "no" is hard to undo.
export function ReminderPrompt({ userId }: { userId: string }) {
  const prompt = usePrompt();
  return (
    <Drawer open={prompt !== null} onOpenChange={(open) => !open && setPrompt(null)}>
      <DrawerContent>{prompt && <PromptBody prompt={prompt} userId={userId} />}</DrawerContent>
    </Drawer>
  );
}

const button = "h-primary w-full rounded-full text-row font-bold";

function PromptBody({ prompt, userId }: { prompt: Prompt; userId: string }) {
  const state = usePushState();
  const [error, setError] = useState<string | null>(null);
  const [turningOn, startTurnOn] = useTransition();
  // Refused in the phone's own question: say how to undo that.
  const shown = prompt === "off" && state === "blocked" ? "blocked" : prompt;
  const { title, text } = PUSH_HELP[shown];

  function turnOn() {
    setError(null);
    startTurnOn(async () => {
      const problem = await enablePush(userId);
      if (problem) setError(problem);
      else if (Notification.permission === "granted") setPrompt(null);
    });
  }

  return (
    <div className="overflow-y-auto px-gutter pb-[calc(env(safe-area-inset-bottom)+20px)]">
      <div className="flex items-start justify-between gap-3">
        <DrawerTitle className="text-sheet">{title}</DrawerTitle>
        <DrawerClose
          aria-label="Close"
          className="grid size-10 flex-none place-items-center rounded-full bg-chip text-green"
        >
          <X className="size-[18px]" strokeWidth={2.4} />
        </DrawerClose>
      </div>
      <DrawerDescription className="mt-2 mb-5 text-meta text-muted-foreground">{text}</DrawerDescription>
      {error && (
        <p role="alert" className="mb-3 text-meta font-semibold text-destructive">
          {error}
        </p>
      )}
      {shown === "off" && (
        <Button type="button" onClick={turnOn} disabled={turningOn} className={`${button} mb-3`}>
          {turningOn ? "Turning on…" : "Turn on notifications"}
        </Button>
      )}
      <DrawerClose asChild>
        <Button type="button" variant="outline" className={`${button} bg-card`}>
          {shown === "off" ? "Not now" : "Got it"}
        </Button>
      </DrawerClose>
    </div>
  );
}
