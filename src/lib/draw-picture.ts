// Client only: draws a SharePicture on a canvas (DESIGN.md §20). It happens on
// the phone; nothing is uploaded.
import { fitRows, PICTURE_BRAND, type SharePicture } from "./share-picture";

/** `top` and `bottom` are kept clear: apps put their own buttons over a story there. */
export const PICTURE_FORMATS = {
  story: { label: "Story", width: 1080, height: 1920, top: 250, bottom: 300 },
  post: { label: "Post", width: 1080, height: 1350, top: 76, bottom: 76 },
} as const;
export type PictureFormat = keyof typeof PICTURE_FORMATS;

/** Left and right. */
const MARGIN = 80;
const WHITE = "#fff";
const CHECK = "M5 12.5l4.5 4.5L19 7.5";
const TROPHY = "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 5M17 6h3a3 3 0 0 1-3 5";

/** The picture as a PNG file. `name` is shown in the corner if given. */
export async function makePicture(picture: SharePicture, format: PictureFormat, name: string | null): Promise<File> {
  const family = `${getComputedStyle(document.documentElement).getPropertyValue("--font-jakarta") || "system-ui"}, sans-serif`;
  // A canvas doesn't wait for web fonts by itself. Without them it uses the phone's own.
  await Promise.all([600, 700, 800].map((weight) => document.fonts.load(`${weight} 40px ${family}`))).catch(() => {});
  const canvas = document.createElement("canvas");
  draw(canvas, picture, format, name, family, themeColors());
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The canvas gave no picture");
  return new File([blob], picture.fileName, { type: "image/png" });
}

type Colors = { background: string; accent: string; onAccent: string; soft: string };

/** The chosen color's light values, so a picture looks the same from a phone in dark mode. */
function themeColors(): Colors {
  const probe = document.createElement("i");
  probe.dataset.color = document.documentElement.dataset.color;
  probe.hidden = true;
  document.body.append(probe);
  const style = getComputedStyle(probe);
  const read = (token: string) => style.getPropertyValue(token).trim();
  const colors = { background: read("--deep"), accent: read("--lime"), onAccent: read("--on-lime"), soft: read("--on-deep") };
  probe.remove();
  return colors;
}

function draw(
  canvas: HTMLCanvasElement,
  picture: SharePicture,
  format: PictureFormat,
  name: string | null,
  family: string,
  colors: Colors,
) {
  const { width, height, top, bottom } = PICTURE_FORMATS[format];
  const story = format === "story";
  const inner = width - MARGIN * 2;
  const right = width - MARGIN;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  const c = context;

  const setFont = (size: number, weight: number, tracking = size > 50 ? -0.03 : -0.01) => {
    c.font = `${weight} ${size}px ${family}`;
    if ("letterSpacing" in c) c.letterSpacing = `${(size * tracking).toFixed(1)}px`;
  };
  /** Writes in the current font and returns the width. */
  const write = (text: string, x: number, y: number, color: string, align: CanvasTextAlign = "left") => {
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(text, x, y);
    return c.measureText(text).width;
  };
  /** Shortens to a width in the current font. */
  const cut = (text: string, max: number) => {
    if (c.measureText(text).width <= max) return text;
    const letters = [...text];
    while (letters.length > 0 && c.measureText(`${letters.join("")}…`).width > max) letters.pop();
    return `${letters.join("").trimEnd()}…`;
  };
  const icon = (path: string, x: number, y: number, size: number, color: string, strokeWidth: number) => {
    c.save();
    c.translate(x, y);
    c.scale(size / 24, size / 24);
    c.strokeStyle = color;
    c.lineWidth = strokeWidth;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.stroke(new Path2D(path));
    c.restore();
  };
  const box = (x: number, y: number, w: number, h: number, radius: number) => {
    c.fillStyle = colors.accent;
    c.beginPath();
    c.roundRect(x, y, w, h, radius);
    c.fill();
  };
  const divider = (y: number) => {
    c.fillStyle = "rgba(255,255,255,.14)";
    c.fillRect(MARGIN, Math.round(y), inner, 2);
  };

  c.fillStyle = colors.background;
  c.fillRect(0, 0, width, height);
  c.textBaseline = "alphabetic";

  // The title is as big as the width allows.
  let titleSize = story ? 216 : 176;
  setFont(titleSize, 800, -0.04);
  while (titleSize > 40 && c.measureText(picture.title).width > inner) setFont((titleSize -= 2), 800, -0.04);

  // Heights are known up front, so a short workout sits in the middle instead of leaving a hole.
  const headHeight = 42 + titleSize * 0.94 + (story ? 260 : 210);
  const footHeight = story ? 124 : 104;
  const room = height - top - bottom - headHeight - footHeight;
  const { shown, extra, lines, height: rowHeight } = fitRows(picture.rows.length, room, story ? 48 : 54, story ? 112 : 92);
  const spare = (room - rowHeight * lines) / 2;
  const rowFont = Math.min(46, Math.round(rowHeight * 0.56));
  const baseline = rowHeight / 2 + rowFont * 0.35;

  // The date, and the records across from it.
  let y = top + spare + 42;
  setFont(38, 600);
  write(picture.date, MARGIN, y, colors.soft);
  if (picture.pill) {
    setFont(32, 700);
    const w = c.measureText(picture.pill).width + 88;
    box(right - w, y - 45, w, 64, 32);
    icon(TROPHY, right - w + 22, y - 29, 32, colors.onAccent, 2.4);
    write(picture.pill, right - w + 62, y - 2, colors.onAccent);
  }

  y += titleSize * 0.74 + (story ? 64 : 46);
  setFont(titleSize, 800, -0.04);
  write(picture.title, MARGIN - titleSize * 0.04, y, WHITE);

  y += titleSize * 0.2 + (story ? 104 : 86);
  picture.stats.forEach(({ value, label }, i) => {
    const x = MARGIN + (inner / 3) * i;
    setFont(64, 800);
    write(value, x, y, colors.accent);
    setFont(32, 600);
    write(label, x, y + 44, colors.soft);
  });
  y += story ? 92 : 78;

  for (const row of picture.rows.slice(0, shown)) {
    divider(y);
    setFont(rowFont, 600);
    const tail = row.tail ? write(row.tail, right, y + baseline, colors.soft, "right") : 0;
    setFont(rowFont, 800);
    const main = write(row.main, right - tail, y + baseline, row.record ? colors.accent : WHITE, "right");
    setFont(rowFont, 700);
    const label = cut(row.name, inner - tail - main - 40 - (row.record ? rowFont + 16 : 0));
    const labelWidth = write(label, MARGIN, y + baseline, WHITE);
    if (row.record) {
      icon(TROPHY, MARGIN + labelWidth + 14, y + rowHeight / 2 - rowFont * 0.46, rowFont * 0.92, colors.accent, 2.2);
    }
    y += rowHeight;
  }
  if (extra > 0) {
    divider(y);
    setFont(rowFont, 600);
    write(`+ ${extra} more ${extra === 1 ? "exercise" : "exercises"}`, MARGIN, y + baseline, colors.soft);
  }

  // Whose app, and whose workout if they want it there.
  const foot = height - bottom - spare;
  box(MARGIN, foot - 56, 56, 56, 15);
  icon(CHECK, MARGIN + 11, foot - 45, 34, colors.onAccent, 3.2);
  setFont(36, 700);
  const brand = write(PICTURE_BRAND, MARGIN + 74, foot - 16, WHITE);
  if (name) {
    setFont(36, 600);
    write(cut(name, inner - 74 - brand - 40), right, foot - 16, colors.soft, "right");
  }
}
