import { describe, expect, it } from "vitest";
import {
  formatDecimal,
  formatQuantity,
  scaleIngredient,
  scaleQuantity,
  servingsFactor,
} from "@/lib/recipes/scale";

describe("scaleQuantity", () => {
  it("duplica cantidades", () => {
    expect(scaleQuantity(2, "unidad", 2)).toEqual({
      quantity: 4,
      unit: "unidad",
    });
    expect(scaleQuantity(2, "cucharadas", 2)).toEqual({
      quantity: 4,
      unit: "cucharadas",
    });
  });

  it("reduce a la mitad y redondea huevos a medios", () => {
    expect(scaleQuantity(1, "unidad", 0.5)).toEqual({
      quantity: 0.5,
      unit: "unidad",
    });
    expect(scaleQuantity(3, "huevos", 0.5)).toEqual({
      quantity: 1.5,
      unit: "huevos",
    });
  });

  it("convierte gramos a kilos cuando resulta legible", () => {
    expect(scaleQuantity(750, "g", 2)).toEqual({
      quantity: 1.5,
      unit: "kg",
    });
    expect(scaleQuantity(300, "g", 2)).toEqual({
      quantity: 600,
      unit: "g",
    });
  });

  it("redondea las cucharadas a cuartos", () => {
    expect(scaleQuantity(1, "cucharadita", 0.25)).toEqual({
      quantity: 0.25,
      unit: "cucharadita",
    });
    expect(scaleQuantity(1, "cucharada", 0.3)).toEqual({
      quantity: 0.25,
      unit: "cucharada",
    });
  });

  it("deja intactas las cantidades nulas y el factor uno", () => {
    expect(scaleQuantity(null, "g", 2)).toEqual({
      quantity: null,
      unit: "g",
    });
    expect(scaleQuantity(1500, "g", 1)).toEqual({
      quantity: 1500,
      unit: "g",
    });
  });

  it("redondea unidades desconocidas a dos decimales", () => {
    expect(scaleQuantity(1, "pizca", 1 / 3)).toEqual({
      quantity: 0.33,
      unit: "pizca",
    });
  });
});

describe("scaleIngredient", () => {
  it("conserva el resto de campos del ingrediente", () => {
    expect(
      scaleIngredient(
        { name: "Tomate", quantity: 100, unit: "g", note: null },
        1.5,
      ),
    ).toEqual({
      name: "Tomate",
      quantity: 150,
      unit: "g",
      note: null,
    });
  });
});

describe("formatQuantity", () => {
  it("usa coma decimal en medidas", () => {
    expect(formatQuantity(1.5, "kg")).toBe("1,5 kg");
    expect(formatQuantity(1500, "g")).toBe("1500 g");
    expect(formatDecimal(333.33)).toBe("333,33");
  });

  it("usa fracciones en unidades contables y cucharadas", () => {
    expect(formatQuantity(0.5, "unidad")).toBe("1/2 unidad");
    expect(formatQuantity(1.5, "huevos")).toBe("1 1/2 huevos");
    expect(formatQuantity(0.25, "cucharadita")).toBe("1/4 cucharadita");
  });

  it("muestra cero y omite la cantidad nula", () => {
    expect(formatQuantity(0, "g")).toBe("0 g");
    expect(formatQuantity(null, "g")).toBe("");
  });
});

describe("servingsFactor", () => {
  it("calcula la proporción entre raciones", () => {
    expect(servingsFactor(8, 4)).toBe(2);
    expect(servingsFactor(2, 4)).toBe(0.5);
    expect(servingsFactor(4, 4)).toBe(1);
    expect(servingsFactor(null, 4)).toBe(1);
    expect(servingsFactor(4, null)).toBe(1);
  });
});
