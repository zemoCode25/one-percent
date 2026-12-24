"use client"

// shadcn Drawer (vaul), restyled to DESIGN.md: green-tinted backdrop, white
// sheet with 32px top corners, the 44 × 5 grab handle, up to 88% height.

import * as React from "react"
import { cn } from "@/lib/utils"
import { Drawer as DrawerPrimitive } from "vaul"

// iOS keeps vaul's own keyboard handling: it also stops Safari from scrolling
// the page, and iOS only opens the keyboard when focus happens during the tap.
function isIOS() {
  return (
    typeof navigator !== "undefined" &&
    (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1))
  )
}

// Everywhere else vaul's version is off. It sizes the sheet from wherever the
// open animation happens to be when the keyboard appears, which makes it jump.
function Drawer({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Root>) {
  return (
    <DrawerPrimitive.Root
      data-slot="drawer"
      repositionInputs={isIOS()}
      {...props}
    />
  )
}

// Pads the sheet by the height the keyboard covers. The sheet stays anchored to
// the bottom of the screen and runs on behind the keyboard, so a full-height
// sheet's top edge never moves and no gap shows while the keyboard slides.
function useKeyboardInset() {
  const cleanup = React.useRef<(() => void) | null>(null)
  return React.useCallback((sheet: HTMLDivElement | null) => {
    cleanup.current?.()
    cleanup.current = null
    const viewport = window.visualViewport
    if (!sheet || !viewport || isIOS()) return

    let covered = 0
    const update = () => {
      if (viewport.scale > 1.01) return // pinch zoom, not a keyboard
      const next = Math.max(
        0,
        Math.round(window.innerHeight - viewport.height - viewport.offsetTop)
      )
      if (next === covered) return
      const grew = next > covered
      covered = next
      sheet.style.paddingBottom = next ? `${next}px` : ""
      const focused = document.activeElement
      if (grew && focused && focused !== sheet && sheet.contains(focused))
        focused.scrollIntoView({ block: "nearest" })
    }
    update()
    viewport.addEventListener("resize", update)
    viewport.addEventListener("scroll", update)
    cleanup.current = () => {
      viewport.removeEventListener("resize", update)
      viewport.removeEventListener("scroll", update)
    }
  }, [])
}

function focusFirstField(sheet: HTMLElement) {
  sheet
    .querySelector<HTMLElement>("[data-sheet-autofocus]")
    ?.focus({ preventScroll: true })
}

function DrawerTrigger({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Trigger>) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />
}

function DrawerPortal({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Portal>) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />
}

function DrawerClose({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Close>) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />
}

function DrawerOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Overlay>) {
  return (
    <DrawerPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-backdrop data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

// To focus a field when the sheet opens, give it `data-sheet-autofocus`, not
// `autoFocus`: the keyboard must wait until the sheet has finished sliding up,
// or the browser scrolls the page to reach a field that is still off screen.
function DrawerContent({
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof DrawerPrimitive.Content>,
  "ref" | "onAnimationEnd" | "onOpenAutoFocus"
>) {
  const keyboardInset = useKeyboardInset()
  return (
    <DrawerPortal data-slot="drawer-portal">
      <DrawerOverlay />
      <DrawerPrimitive.Content
        data-slot="drawer-content"
        ref={keyboardInset}
        onOpenAutoFocus={(e) => {
          if (isIOS() && e.currentTarget instanceof HTMLElement)
            focusFirstField(e.currentTarget)
        }}
        onAnimationEnd={(e) => {
          if (
            e.target === e.currentTarget &&
            e.currentTarget.dataset.state === "open" &&
            !isIOS()
          )
            focusFirstField(e.currentTarget)
        }}
        className={cn(
          "group/drawer-content fixed z-50 flex h-auto flex-col bg-card text-sm text-card-foreground data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:mt-24 data-[vaul-drawer-direction=bottom]:max-h-[88vh] data-[vaul-drawer-direction=bottom]:rounded-t-sheet data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=left]:w-3/4 data-[vaul-drawer-direction=left]:rounded-r-xl data-[vaul-drawer-direction=left]:border-r data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=right]:rounded-l-xl data-[vaul-drawer-direction=right]:border-l data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:mb-24 data-[vaul-drawer-direction=top]:max-h-[80vh] data-[vaul-drawer-direction=top]:rounded-b-xl data-[vaul-drawer-direction=top]:border-b data-[vaul-drawer-direction=left]:sm:max-w-sm data-[vaul-drawer-direction=right]:sm:max-w-sm",
          className
        )}
        {...props}
      >
        {/* Grab handle (DESIGN.md: 44 × 5, #E2E3DD) */}
        <div className="mx-auto mt-2.5 mb-[18px] hidden h-[5px] w-11 shrink-0 rounded-full bg-[#E2E3DD] group-data-[vaul-drawer-direction=bottom]/drawer-content:block" />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPortal>
  )
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn(
        "flex flex-col gap-0.5 p-4 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-center group-data-[vaul-drawer-direction=top]/drawer-content:text-center md:gap-0.5 md:text-left",
        className
      )}
      {...props}
    />
  )
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

function DrawerTitle({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Title>) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn(
        "font-heading text-base font-medium text-foreground",
        className
      )}
      {...props}
    />
  )
}

function DrawerDescription({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Description>) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
}
