import { createCn } from "cn/config";

// Class merging that knows our design tokens (src/app/globals.css). Without
// this, cn can't tell `text-row` is a font size (it treats it like a colour)
// or that `h-primary` / `rounded-card` are a height and a radius, so shadcn's
// defaults (`text-sm`, `h-8`, `rounded-lg`) survive next to ours and the CSS
// order decides. Keep these lists in step with globals.css.
//
// shadcn's CLI generates `import { cn } from "cn"`; after `shadcn add`,
// switch the component to `import { cn } from "@/lib/utils"`.
export const cn = createCn({
  extend: {
    theme: {
      text: [
        "display",
        "hero",
        "session",
        "stat",
        "title",
        "task",
        "sheet",
        "section",
        "row",
        "meta",
        "eyebrow",
      ],
      spacing: ["gutter", "cards", "card", "primary", "logger", "tabbar"],
      radius: ["field", "card", "streak", "sheet"],
    },
  },
});
