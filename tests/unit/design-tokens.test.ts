import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const UI_DIRS = ["app", "components"];

function collectFiles(directory: string, extensions: string[]): string[] {
  const absolute = join(ROOT, directory);

  try {
    if (!statSync(absolute).isDirectory()) return [];
  } catch {
    return [];
  }

  return readdirSync(absolute).flatMap((entry) => {
    const path = join(absolute, entry);
    const stats = statSync(path);

    if (stats.isDirectory()) {
      return collectFiles(join(directory, entry), extensions);
    }

    return extensions.some((extension) => entry.endsWith(extension)) ? [path] : [];
  });
}

const componentFiles = UI_DIRS.flatMap((directory) =>
  collectFiles(directory, [".tsx"]),
);

describe("sistema de diseño", () => {
  it("no usa Inter, Roboto ni Open Sans", () => {
    const forbidden = /\b(Inter|Roboto|Open Sans)\b/;
    const offenders = componentFiles.filter((file) =>
      forbidden.test(readFileSync(file, "utf8")),
    );

    expect(offenders.map((file) => relative(ROOT, file))).toEqual([]);
  });

  it("no declara colores literales fuera de los tokens del tema", () => {
    const literalColor = /#[0-9a-fA-F]{3,8}\b|\brgba?\(/;
    const offenders = componentFiles.filter((file) =>
      literalColor.test(readFileSync(file, "utf8")),
    );

    expect(offenders.map((file) => relative(ROOT, file))).toEqual([]);
  });

  it("no usa sombras difusas ni degradados", () => {
    const banned = /\bshadow-(sm|md|lg|xl|2xl)\b|\bbg-gradient-to\b|\bfrom-(?!transparent)/;
    const offenders = componentFiles.filter((file) =>
      banned.test(readFileSync(file, "utf8")),
    );

    expect(offenders.map((file) => relative(ROOT, file))).toEqual([]);
  });
});
