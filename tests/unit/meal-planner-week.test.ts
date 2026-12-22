import { describe, expect, it } from "vitest";
import {
  addDays,
  isValidIsoDate,
  mondayOf,
  parseWeekParam,
  shiftWeek,
  todayInAppZone,
  weekDays,
} from "@/lib/meal-planner/week";

describe("semana del plan", () => {
  it("calcula el lunes de una fecha y sus siete días", () => {
    expect(mondayOf("2026-11-17")).toBe("2026-11-16");
    expect(weekDays("2026-11-16")).toEqual([
      "2026-11-16",
      "2026-11-17",
      "2026-11-18",
      "2026-11-19",
      "2026-11-20",
      "2026-11-21",
      "2026-11-22",
    ]);
  });

  it("cruza el cambio de mes y de año", () => {
    expect(mondayOf("2026-01-01")).toBe("2025-12-29");
    expect(weekDays("2025-12-29")).toEqual([
      "2025-12-29",
      "2025-12-30",
      "2025-12-31",
      "2026-01-01",
      "2026-01-02",
      "2026-01-03",
      "2026-01-04",
    ]);
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("avanza y retrocede semanas completas", () => {
    expect(shiftWeek("2026-11-16", 1)).toBe("2026-11-23");
    expect(shiftWeek("2026-11-16", -1)).toBe("2026-11-09");
    expect(shiftWeek("2025-12-29", -1)).toBe("2025-12-22");
  });

  it("usa la zona de la aplicación para el día de hoy", () => {
    expect(todayInAppZone(new Date("2026-11-17T10:00:00Z"))).toBe(
      "2026-11-17",
    );
    expect(todayInAppZone(new Date("2026-11-17T23:30:00Z"))).toBe(
      "2026-11-18",
    );
    expect(todayInAppZone(new Date("2026-07-01T22:30:00Z"))).toBe(
      "2026-07-02",
    );
  });

  it("resuelve ?week a un lunes y cae en la semana actual si falta o es inválido", () => {
    const now = new Date("2026-11-17T10:00:00Z");

    expect(parseWeekParam(undefined, now)).toBe("2026-11-16");
    expect(parseWeekParam("", now)).toBe("2026-11-16");
    expect(parseWeekParam("2026-11-20", now)).toBe("2026-11-16");
    expect(parseWeekParam(["2026-11-18"], now)).toBe("2026-11-16");
    expect(parseWeekParam("cualquier-cosa", now)).toBe("2026-11-16");
    expect(parseWeekParam("2026-02-31", now)).toBe("2026-11-16");
  });

  it("rechaza fechas que no existen en el calendario", () => {
    expect(isValidIsoDate("2026-02-28")).toBe(true);
    expect(isValidIsoDate("2026-02-31")).toBe(false);
    expect(isValidIsoDate("17-11-2026")).toBe(false);
  });
});
