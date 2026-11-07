import { describe, expect, it } from "vitest";
import { formatMediaTime } from "@/lib/media/format-time";

describe("formatMediaTime", () => {
  it("devuelve 0:00 para valores no finitos o negativos", () => {
    expect(formatMediaTime(-3)).toBe("0:00");
    expect(formatMediaTime(Number.NaN)).toBe("0:00");
    expect(formatMediaTime(Number.POSITIVE_INFINITY)).toBe("0:00");
  });

  it("formatea minutos y segundos con dos dígitos", () => {
    expect(formatMediaTime(0)).toBe("0:00");
    expect(formatMediaTime(5)).toBe("0:05");
    expect(formatMediaTime(65)).toBe("1:05");
    expect(formatMediaTime(59.9)).toBe("0:59");
  });

  it("añade las horas cuando hacen falta", () => {
    expect(formatMediaTime(3600)).toBe("1:00:00");
    expect(formatMediaTime(3661)).toBe("1:01:01");
  });
});
