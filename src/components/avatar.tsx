"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

// The person's Google photo, or their initial when there isn't one or it
// can't load (offline). Decorative: the name or a label is always next to it.
export function Avatar({ name, image, className }: { name: string; image: string | null; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-11 flex-none place-items-center overflow-hidden rounded-full bg-green text-[17px] font-bold text-white",
        className,
      )}
    >
      {image && !failed ? (
        <Image
          // Google's default is 96px wide, too small for Profile on a phone.
          src={image.replace(/=s\d+-c$/, "=s216-c")}
          alt=""
          width={72}
          height={72}
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        [...name.trim()][0]?.toUpperCase()
      )}
    </span>
  );
}
