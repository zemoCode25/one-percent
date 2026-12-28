import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { runInNewContext } from "node:vm";
import { COLORS, DEFAULT_THEME, PAGE_COLOR, parseTheme, THEME_SCRIPT } from "./theme";

// ───────── themes.css ─────────

type Tokens = Record<string, string>;
const css = readFileSync("src/app/themes.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
  selectors: selector.split(",").map((s) => s.trim()),
  tokens: Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()])) as Tokens,
}));

/** What <html data-color data-mode> ends up with, in the browser's order. */
function tokens(color: string, mode: "light" | "dark"): Tokens {
  const matching = [":root", `[data-color="${color}"]`];
  if (mode === "dark") matching.push('[data-mode="dark"]');
  const both = `[data-mode="dark"][data-color="${color}"]`;
  const plain = blocks.filter((b) => b.selectors.some((s) => matching.includes(s)));
  const exact = mode === "dark" ? blocks.filter((b) => b.selectors.includes(both)) : [];
  return Object.assign({}, ...[...plain, ...exact].map((b) => b.tokens));
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ["bg", "card", "field", "chip"];
/** Text on what it sits on: WCAG AA is 4.5. */
const TEXT: [string, string[]][] = [
  ["green", [...SURFACES, "lime-tint", "thumb", "event-sage", "event-stone", "event-sand", "event-mist"]],
  ["ink-soft", SURFACES],
  ["muted-text", SURFACES],
  ["muted-2", ["bg", "card", "chip", "disabled"]],
  ["green-soft", ["bg", "card", "lime-tint"]],
  ["on-lime", ["lime"]],
  ["lime", ["deep"]],
  ["on-deep", ["deep"]],
  ["danger", ["bg", "card"]],
  ...["blue", "plum", "teal", "amber", "stone"].map((t): [string, string[]] => [`tone-${t}-fg`, [`tone-${t}-bg`, "card"]]),
  ...["high", "med", "low"].map((p): [string, string[]] => [`pri-${p}-fg`, [`pri-${p}-bg`, "bg", "card"]]),
];

describe("themes.css", () => {
  for (const color of COLORS) {
    for (const mode of ["light", "dark"] as const) {
      const t = tokens(color, mode);
      it(`${color} ${mode}: text is readable`, () => {
        const low: string[] = [];
        const check = (name: string, a: string, on: string, least: number) => {
          const ratio = contrast(a, t[on]);
          if (!(ratio >= least)) low.push(`${name} on ${on}: ${ratio.toFixed(2)} < ${least}`);
        };
        for (const [text, surfaces] of TEXT) for (const on of surfaces) check(text, t[text], on, 4.5);
        check("white", "#ffffff", "deep", 4.5);
        check("white", "#ffffff", "danger-solid", 4.5);
        for (const on of ["bg", "card"]) check("ring-border", t["ring-border"], on, 3);
        assert.deepEqual(low, []);
      });
      it(`${color} ${mode}: the status bar matches the page`, () => {
        assert.equal(PAGE_COLOR[color][mode], t.bg);
      });
    }
  }

  it("every color sets the same tokens", () => {
    const names = (selector: string) =>
      Object.keys(blocks.find((b) => b.selectors.includes(selector))!.tokens).sort();
    for (const color of ["yellow", "red"]) {
      assert.deepEqual(names(`[data-color="${color}"]`), names('[data-color="purple"]'));
      assert.deepEqual(names(`[data-mode="dark"][data-color="${color}"]`), names('[data-mode="dark"][data-color="purple"]'));
    }
  });
});

// ───────── What's saved, and the script that applies it ─────────

describe("parseTheme", () => {
  it("reads a saved theme", () => assert.deepEqual(parseTheme("system red"), { mode: "system", color: "red" }));
  it("falls back for nothing or nonsense", () => {
    assert.deepEqual(parseTheme(null), DEFAULT_THEME);
    assert.deepEqual(parseTheme("dim constructor"), DEFAULT_THEME);
    assert.deepEqual(parseTheme("dark"), { mode: "dark", color: "green" });
  });
});

/** A page just big enough for the script. */
function open(saved: string | null, phoneIsDark = false) {
  const dataset: Record<string, string> = {};
  const metas: { name?: string; content?: string }[] = [];
  const dark = { matches: phoneIsDark, change: () => {}, addEventListener: (_: string, f: () => void) => (dark.change = f) };
  const window: { opTheme?: (theme: string) => void } = {};
  runInNewContext(THEME_SCRIPT, {
    window,
    document: {
      documentElement: { dataset },
      createElement: () => ({}),
      head: { appendChild: (meta: object) => metas.push(meta) },
    },
    localStorage: {
      getItem() {
        if (saved === "blocked") throw new Error("SecurityError");
        return saved;
      },
    },
    matchMedia: () => dark,
    addEventListener: () => {},
  });
  return { dataset, metas, dark, window };
}

describe("the script in <head>", () => {
  it("applies the saved theme and its status bar color", () => {
    const { dataset, metas } = open("dark purple");
    assert.deepEqual({ ...dataset }, { color: "purple", mode: "dark" });
    assert.deepEqual(metas.map((m) => [m.name, m.content]), [["theme-color", PAGE_COLOR.purple.dark]]);
  });
  it("starts as light green, also when storage is blocked", () => {
    for (const saved of [null, "blocked", "nonsense"]) {
      assert.deepEqual({ ...open(saved, true).dataset }, { color: "green", mode: "light" });
    }
  });
  it("follows the phone on System, and only then", () => {
    const system = open("system red", true);
    assert.equal(system.dataset.mode, "dark");
    system.dark.matches = false;
    system.dark.change();
    assert.deepEqual({ ...system.dataset }, { color: "red", mode: "light" });
    const light = open("light red");
    light.dark.matches = true;
    light.dark.change();
    assert.equal(light.dataset.mode, "light");
  });
  it("switches without adding a second status bar tag", () => {
    const { dataset, metas, window } = open(null);
    window.opTheme!("dark yellow");
    assert.deepEqual({ ...dataset }, { color: "yellow", mode: "dark" });
    assert.deepEqual(metas.map((m) => m.content), [PAGE_COLOR.yellow.dark]);
  });
});
