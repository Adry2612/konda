import { describe, expect, it } from "vitest";
import { normalizeEquipment } from "@/lib/recipes/equipment";

describe("normalizeEquipment", () => {
  it("pone la inicial en mayúscula y quita duplicados", () => {
    expect(
      normalizeEquipment(["sartén", "Sartén", "  batidora  "]),
    ).toEqual(["Sartén", "Batidora"]);
  });

  it("aplica el glosario de España", () => {
    expect(normalizeEquipment(["licuadora", "olla"])).toEqual([
      "Batidora de vaso",
      "Cacerola",
    ]);
  });

  it("descarta utensilios que en realidad son ingredientes", () => {
    expect(
      normalizeEquipment(["Sal", "Sartén"], ["sal", "pimienta"]),
    ).toEqual(["Sartén"]);
  });

  it("ignora valores vacíos o que no son texto", () => {
    expect(normalizeEquipment(["", "   ", 3, null, "Bol"])).toEqual(["Bol"]);
  });

  it("limita la lista a doce utensilios", () => {
    const items = Array.from({ length: 15 }, (_, index) => `Utensilio ${index}`);

    expect(normalizeEquipment(items)).toHaveLength(12);
  });

  it("tolera valores que no son listas", () => {
    expect(normalizeEquipment(undefined)).toEqual([]);
  });
});
