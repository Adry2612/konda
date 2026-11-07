import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const AI_DIR = join(process.cwd(), "lib", "ai");
const CLIENT_ONLY_FILES = new Set(["credentials.ts"]);

const serverFiles = readdirSync(AI_DIR)
  .filter((file) => file.endsWith(".ts") && !CLIENT_ONLY_FILES.has(file))
  .map((file) => join(AI_DIR, file));

describe("persistencia de la clave en el servidor", () => {
  it("ningún módulo de IA del servidor escribe en almacenamiento o base de datos", () => {
    const offenders = serverFiles.filter((file) => {
      const source = readFileSync(file, "utf8");
      // `.from("tabla")` delata acceso a base de datos; `Buffer.from(...)`
      // es una conversión legítima y no debe contar como persistencia.
      return /localStorage|sessionStorage|document\.cookie|\.from\(\s*["']/.test(
        source,
      );
    });

    expect(offenders.map((file) => file.replace(process.cwd(), ""))).toEqual(
      [],
    );
  });

  it("las cabeceras con la clave solo se leen en el handler", () => {
    const readers = serverFiles.filter((file) =>
      /x-ai-key/.test(readFileSync(file, "utf8")),
    );

    expect(readers.map((file) => file.replace(process.cwd(), ""))).toEqual([
      "/lib/ai/handler.ts",
    ]);
  });
});
