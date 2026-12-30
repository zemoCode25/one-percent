"use client";

import { Check, Share, Trophy } from "lucide-react";
import { Dialog } from "radix-ui";
import { createContext, use, useEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import type { WorkoutHistoryItem } from "@/lib/progress";
import { workoutPicture, type SharePicture } from "@/lib/share-picture";
import type { WeightUnit } from "@/lib/training";
import { cn } from "@/lib/utils";
import { ShareSheet } from "./share-sheet";

// When each part comes in, in ms. The screen itself opens in 450.
const CHECK_AT = 150;
const DATE_AT = 320;
const TITLE_AT = 380;
const STATS_AT = 520;
const COUNT_AT = 600;
const COUNT_MS = 900;
const ROWS_AT = 900;
const ROW_STEP = 70;
/** Longer than the last part takes. */
const SETTLE_MS = 500;

type Result = { picture: SharePicture; name: string | null };
type ShowResult = (workout: WorkoutHistoryItem, unit: WeightUnit, name: string | null) => void;

const ShowResultContext = createContext<ShowResult>(() => {});

/** Shows a finished workout's result over the whole screen (DESIGN.md §21). */
export const useShowResult = () => use(ShowResultContext);

export function WorkoutResultProvider({ children }: { children: React.ReactNode }) {
  // Kept while it fades out, so `open` is on its own.
  const [result, setResult] = useState<Result | null>(null);
  const [open, setOpen] = useState(false);

  const show: ShowResult = (workout, unit, name) => {
    setResult({ picture: workoutPicture(workout, unit), name });
    setOpen(true);
  };

  return (
    <ShowResultContext value={show}>
      {children}
      {result && <WorkoutResult {...result} open={open} onOpenChange={setOpen} />}
    </ShowResultContext>
  );
}

function WorkoutResult({
  picture,
  name,
  open,
  onOpenChange,
}: Result & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <ResultScreen picture={picture} name={name} onDone={() => onOpenChange(false)} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Mounted each time it opens, so the animation plays once per workout. */
function ResultScreen({ picture, name, onDone }: Result & { onDone: () => void }) {
  const [playing, setPlaying] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const doneRef = useRef<HTMLButtonElement>(null);
  const rowsEnd = ROWS_AT + picture.rows.length * ROW_STEP;

  useEffect(() => {
    const timer = setTimeout(() => setPlaying(false), Math.max(rowsEnd, COUNT_AT + COUNT_MS) + SETTLE_MS);
    return () => clearTimeout(timer);
  }, [rowsEnd]);

  // Each part waits for its turn. Without the animation it's simply there.
  const enter = (at: number): { className: string; style?: CSSProperties } =>
    playing
      ? { className: "animate-result-in motion-reduce:animate-none", style: { animationDelay: `${at}ms` } }
      : { className: "" };
  const part = (at: number, className: string) => {
    const { className: animation, style } = enter(at);
    return { className: cn(className, animation), style };
  };

  return (
    <Dialog.Content
      aria-describedby={undefined}
      onOpenAutoFocus={(e) => {
        e.preventDefault();
        doneRef.current?.focus({ preventScroll: true });
      }}
      // A tap anywhere skips to the end.
      onClick={() => setPlaying(false)}
      className={cn(
        "fixed inset-0 z-40 flex flex-col bg-deep px-gutter pt-[calc(env(safe-area-inset-top)+20px)] pb-[calc(env(safe-area-inset-bottom)+20px)] text-white outline-none data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards",
        playing && "animate-result-open motion-reduce:animate-none",
      )}
    >
      <div className="flex h-[52px] flex-none items-center justify-between">
        <span
          {...part(CHECK_AT, "grid size-[52px] place-items-center rounded-full bg-lime text-on-lime")}
        >
          <Check
            className={cn("size-7", playing && "[&_path]:animate-result-draw motion-reduce:[&_path]:animate-none")}
            strokeWidth={3.2}
            aria-hidden
          />
        </span>
        {picture.pill && (
          <span
            {...part(
              rowsEnd,
              "inline-flex h-9 items-center gap-1.5 rounded-full bg-lime px-3.5 text-[14px] font-bold text-on-lime",
            )}
          >
            <Trophy className="size-4" strokeWidth={2.4} aria-hidden />
            {picture.pill}
          </span>
        )}
      </div>

      <p {...part(DATE_AT, "mt-5 flex-none text-[15px] font-semibold text-on-deep")}>{picture.date}</p>
      <Dialog.Title
        {...part(
          TITLE_AT,
          "-ml-0.5 flex-none text-[clamp(52px,18vw,76px)] leading-[1.05] font-extrabold tracking-[-0.035em]",
        )}
      >
        {picture.title}
        <span className="sr-only"> workout finished</span>
      </Dialog.Title>

      <dl {...part(STATS_AT, "mt-3 grid flex-none grid-cols-3 gap-3 pb-4")}>
        {picture.stats.map(({ value, label }) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-[13px] font-semibold text-on-deep">{label}</dt>
            <dd className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.03em] text-lime tabular-nums">
              <span className="sr-only">{value}</span>
              <CountUp value={value} playing={playing} />
            </dd>
          </div>
        ))}
      </dl>

      <ul className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]">
        {picture.rows.map((row, i) => (
          <li
            key={i}
            {...part(
              ROWS_AT + i * ROW_STEP,
              "flex min-h-[42px] items-center justify-between gap-3 border-t border-white/14 text-[16px] font-semibold tracking-[-0.015em]",
            )}
          >
            <span className="min-w-0">
              {row.name}
              {row.record && (
                <Trophy
                  className="ml-1.5 inline size-4 align-[-2px] text-lime"
                  strokeWidth={2.2}
                  role="img"
                  aria-label="New record"
                />
              )}
            </span>
            <span className={cn("flex-none font-extrabold tabular-nums", row.record && "text-lime")}>
              {row.main}
              <span className="font-semibold text-on-deep">{row.tail}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-none gap-3 pt-4">
        <Button
          type="button"
          onClick={() => setShareOpen(true)}
          className="h-primary min-w-0 flex-1 gap-2 rounded-full bg-white/12 px-3 text-row font-bold text-white hover:bg-white/16"
        >
          <Share className="size-[18px]" strokeWidth={2} aria-hidden />
          Share
        </Button>
        <Button
          ref={doneRef}
          type="button"
          onClick={onDone}
          className="h-primary min-w-0 flex-1 rounded-full px-3 text-row font-bold"
        >
          Done
        </Button>
      </div>

      <ShareSheet open={shareOpen} onOpenChange={setShareOpen} title="Share workout" picture={picture} name={name} />
    </Dialog.Content>
  );
}

/** Counts from 0 to a number like "5,252". Screen readers get the number itself, beside it. */
function CountUp({ value, playing }: { value: string; playing: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = Number(value.replaceAll(",", ""));
    const start = performance.now() + COUNT_AT;
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
      el.textContent = Math.round(target * (1 - (1 - t) ** 3)).toLocaleString("en-US");
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = value;
    };
  }, [value, playing]);
  return (
    <span ref={ref} aria-hidden>
      {value}
    </span>
  );
}
