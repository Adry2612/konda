import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CSS = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");

function readTokens(): Map<string, string> {
  const tokens = new Map<string, string>();

  for (const match of CSS.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6});/g)) {
    tokens.set(match[1], match[2]);
  }

  return tokens;
}

function channel(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const value = hex.replace("#", "");
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);

  return (
    0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue)
  );
}

export function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));

  return (lighter + 0.05) / (darker + 0.05);
}

const tokenPairs = [
  ["ink", "canvas"],
  ["ink", "surface"],
  ["ink", "raised"],
  ["ink-muted", "canvas"],
  ["ink-muted", "surface"],
  ["ink-muted", "raised"],
  ["tag-red", "tag-red-surface"],
  ["tag-blue", "tag-blue-surface"],
  ["tag-green", "tag-green-surface"],
  ["tag-amber", "tag-amber-surface"],
  ["on-accent", "accent"],
  ["accent-ink", "accent-deep"],
  ["accent-ink", "canvas"],
  ["ink", "accent-deep"],
  ["accent-ink", "canvas"],
  ["accent-ink", "surface"],
  ["accent-ink", "raised"],
  ["accent-ink", "tag-red-surface"],
] as const;

describe("contraste WCAG AA del tema", () => {
  const tokens = readTokens();

  it("calcula los extremos conocidos", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrastRatio("#777777", "#888888")).toBeLessThan(4.5);
  });

  it.each(tokenPairs)(
    "%s sobre %s cumple 4.5:1",
    (foregroundToken, backgroundToken) => {
      const foreground = tokens.get(foregroundToken);
      const background = tokens.get(backgroundToken);

      expect(foreground, `falta --color-${foregroundToken}`).toBeDefined();
      expect(background, `falta --color-${backgroundToken}`).toBeDefined();

      const ratio = contrastRatio(foreground!, background!);

      expect(
        ratio,
        `${foregroundToken} sobre ${backgroundToken} = ${ratio.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(4.5);
    },
  );
});
