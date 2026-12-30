"use client";

import { Download, Share } from "lucide-react";
import { useOffline } from "next/offline";
import { useEffect, useState } from "react";
import { Block } from "@/components/skeleton";
import { ToggleRow } from "@/components/toggle-row";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { ViewSwitch } from "@/components/view-switch";
import { makePicture, PICTURE_FORMATS, type PictureFormat } from "@/lib/draw-picture";
import type { SharePicture } from "@/lib/share-picture";
import { CloseButton } from "./close-button";

const FORMATS = (Object.keys(PICTURE_FORMATS) as PictureFormat[]).map((value) => ({
  value,
  label: PICTURE_FORMATS[value].label,
}));

/** A link has to outlive the tap on Download, which reads it a moment later. */
const REVOKE_AFTER_MS = 60_000;

const canShare = (file: File) => {
  try {
    return navigator.canShare?.({ files: [file] }) ?? false;
  } catch {
    return false;
  }
};

type Made = { picture: SharePicture; format: PictureFormat; name: string | null; file: File | null; url: string };

/** Draws the picture again whenever it changes. Null until it's ready; no file if it failed. */
function useMadePicture(picture: SharePicture | null, format: PictureFormat, name: string | null): Made | null {
  const [made, setMade] = useState<Made | null>(null);
  useEffect(() => {
    if (!picture) return;
    let gone = false;
    let url = "";
    makePicture(picture, format, name).then(
      (file) => {
        if (gone) return;
        url = URL.createObjectURL(file);
        setMade({ picture, format, name, file, url });
      },
      (error) => {
        console.error("[share] drawing failed", error);
        if (!gone) setMade({ picture, format, name, file: null, url: "" });
      },
    );
    return () => {
      gone = true;
      if (url) setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
    };
  }, [picture, format, name]);
  return made && made.picture === picture && made.format === format && made.name === name ? made : null;
}

/**
 * A picture of a workout or of the personal records, to download or send
 * through the phone's share menu (DESIGN.md §20).
 */
export function ShareSheet({
  open,
  onOpenChange,
  title,
  picture,
  name,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Null while it's still being fetched. Keep the same object between renders. */
  picture: SharePicture | null;
  /** The person's name, which they can choose to show. */
  name: string | null;
  /** Why there's no picture. */
  error?: string | null;
}) {
  const [format, setFormat] = useState<PictureFormat>("story");
  const [showName, setShowName] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);
  const made = useMadePicture(picture, format, showName ? name : null);
  const file = made?.file ?? null;
  const { width, height } = PICTURE_FORMATS[format];
  const message = error ?? (made && !file ? "Couldn't make the picture. Try again." : null);
  // Next keeps trying to fetch it, and the picture appears once they're back.
  const waitingForConnection = useOffline() && !picture && !error;

  async function share() {
    if (!file) return;
    setShareFailed(false);
    try {
      await navigator.share({ files: [file] });
    } catch (e) {
      // AbortError: they closed the menu. InvalidStateError: it's already open.
      const reason = e instanceof DOMException ? e.name : "";
      if (reason !== "AbortError" && reason !== "InvalidStateError") setShareFailed(true);
    }
  }

  // Until there's a file to ask about, assume it can be shared, so the buttons don't jump on a phone.
  const shareable = file === null || canShare(file);

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        setShareFailed(false);
        onOpenChange(next);
      }}
    >
      <DrawerContent>
        <div className="overflow-y-auto px-gutter pb-[calc(env(safe-area-inset-bottom)+28px)]">
          <div className="flex items-center justify-between">
            <DrawerTitle className="text-sheet font-extrabold">{title}</DrawerTitle>
            <CloseButton label="Close" onClick={() => onOpenChange(false)} />
          </div>
          <DrawerDescription className="sr-only">A picture to download or share. It&apos;s made on this phone.</DrawerDescription>

          <div className="my-4 grid h-[min(396px,44vh)] place-items-center">
            {message ? (
              <p role="alert" className="text-center text-meta text-destructive">
                {message}
              </p>
            ) : waitingForConnection ? (
              <p role="status" className="text-center text-meta text-muted-foreground">
                You&rsquo;re offline. The picture appears once you&rsquo;re connected.
              </p>
            ) : (
              <div className="h-full overflow-hidden rounded-card bg-deep" style={{ aspectRatio: `${width}/${height}` }}>
                {made ? (
                  // A picture made on this phone: there's nothing for next/image to optimize.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={made.url} alt="Preview of the picture" className="block size-full" />
                ) : (
                  <Block className="size-full rounded-none" />
                )}
              </div>
            )}
          </div>

          <ViewSwitch label="Size" options={FORMATS} value={format} onChange={setFormat} />
          {name && (
            <ToggleRow label="Show my name" on={showName} onToggle={() => setShowName(!showName)} className="mt-3" />
          )}

          <div className="mt-4 flex gap-3">
            <Button
              asChild
              variant="outline"
              className="h-primary min-w-0 flex-1 gap-2 rounded-full border-lime-line bg-lime-tint px-3 text-row font-bold text-green aria-disabled:pointer-events-none aria-disabled:opacity-50"
            >
              <a href={made?.url || undefined} download={file?.name} aria-disabled={!file}>
                <Download className="size-[18px]" strokeWidth={2} aria-hidden />
                Download
              </a>
            </Button>
            {shareable && (
              <Button
                type="button"
                disabled={!file}
                onClick={share}
                className="h-primary min-w-0 flex-1 gap-2 rounded-full px-3 text-row font-bold"
              >
                <Share className="size-[18px]" strokeWidth={2} aria-hidden />
                Share
              </Button>
            )}
          </div>
          {shareFailed && (
            <p role="alert" className="mt-3 text-center text-meta text-destructive">
              Couldn&apos;t share it. Try Download.
            </p>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
