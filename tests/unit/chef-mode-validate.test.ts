import { describe, expect, it } from "vitest";
import { preservesNumbers, validateStyledRecipe } from "@/lib/chef-modes/validate";

const steps = [
  { instruction: "Calienta el horno a 180 °C durante 20 minutos.", durationSeconds: 1200 },
  { instruction: "Mezcla 200 g de harina con 2 huevos.", durationSeconds: 300 },
  { instruction: "Sirve con sal al gusto.", durationSeconds: null },
];

function styled(overrides: Record<string, unknown> = {}) {
  return {
    mode: "bear",
    closing: "¡Servicio!",
    steps: [
      {
        speaker: "carmy",
        instruction:
          "Oye, familia: horno a 180 °C, 20 minutos. No lo toques.",
      },
      {
        speaker: "sydney",
        instruction: "Mise en place: 200 g de harina, 2 huevos. Vamos.",
      },
      {
        speaker: "richie",
        instruction: "Emplata y remata con sal al gusto.",
      },
    ],
    ...overrides,
  };
}

describe("preservesNumbers", () => {
  it("acepta los mismos números con distinto separador decimal", () => {
    expect(preservesNumbers("Usa 1,5 kg de harina.", "Usa 1.5 kg de harina.")).toBe(
      true,
    );
  });

  it("detecta un número perdido o alterado", () => {
    expect(preservesNumbers("Hornea 20 minutos.", "Hornea 200 minutos.")).toBe(
      false,
    );
  });

  it("no exige números cuando el original no los tiene", () => {
    expect(preservesNumbers("Mezcla y sirve.", "Fuego, familia.")).toBe(true);
  });
});

describe("validateStyledRecipe", () => {
  it("acepta una narración que conserva los datos", () => {
    expect(validateStyledRecipe(styled(), steps, "bear")).toMatchObject({
      mode: "bear",
      closing: "¡Servicio!",
      steps: [
        { speaker: "carmy" },
        { speaker: "sydney" },
        { speaker: "richie" },
      ],
    });
  });

  it("devuelve al texto original el paso que pierde un valor", () => {
    const result = validateStyledRecipe(
      styled({
        steps: [
          {
            speaker: "carmy",
            instruction: "Horno a 180 °C. No lo toques.",
          },
          {
            speaker: "sydney",
            instruction: "Mise en place: 200 g de harina, 2 huevos.",
          },
          {
            speaker: "richie",
            instruction: "Emplata y remata con sal al gusto.",
          },
        ],
      }),
      steps,
      "bear",
    );

    expect(result?.steps[0]).toEqual({
      speaker: "carmy",
      instruction: steps[0].instruction,
    });
    expect(result?.steps[1].instruction).toContain("Mise en place");
  });

  it("conserva la narración aunque varios pasos pierdan números", () => {
    const result = validateStyledRecipe(
      styled({
        steps: [
          { speaker: "carmy", instruction: "Horno caliente." },
          { speaker: "sydney", instruction: "Mezcla los ingredientes." },
          {
            speaker: "richie",
            instruction: "Emplata y remata con sal al gusto.",
          },
        ],
      }),
      steps,
      "bear",
    );

    expect(result).not.toBeNull();
    expect(result?.steps[0].instruction).toBe(steps[0].instruction);
    expect(result?.steps[1].instruction).toBe(steps[1].instruction);
    expect(result?.steps[2].instruction).toContain("Emplata");
  });

  it("mantiene la narración si falla exactamente la mitad", () => {
    const twoSteps = steps.slice(0, 2);
    const result = validateStyledRecipe(
      styled({
        steps: [
          { speaker: "carmy", instruction: "Horno caliente." },
          {
            speaker: "sydney",
            instruction: "Mise en place: 200 g de harina, 2 huevos.",
          },
        ],
      }),
      twoSteps,
      "bear",
    );

    expect(result?.steps).toHaveLength(2);
    expect(result?.steps[0].instruction).toBe(twoSteps[0].instruction);
  });

  it("rechaza un número de pasos distinto", () => {
    expect(
      validateStyledRecipe(
        styled({
          steps: [
            { speaker: "carmy", instruction: "180 °C, 20 minutos." },
          ],
        }),
        steps,
        "bear",
      ),
    ).toBeNull();
  });

  it("rechaza un personaje desconocido", () => {
    const result = validateStyledRecipe(
      styled({
        steps: [
          { speaker: "michael", instruction: "180 °C, 20 minutos." },
          { speaker: "sydney", instruction: "200 g, 2 huevos." },
          { speaker: "richie", instruction: "Sal al gusto." },
        ],
      }),
      steps,
      "bear",
    );

    expect(result).toBeNull();
  });

  it("rechaza un cierre demasiado largo", () => {
    expect(
      validateStyledRecipe(
        styled({ closing: "x".repeat(161) }),
        steps,
        "bear",
      ),
    ).toBeNull();
  });

  it("rechaza un modo distinto", () => {
    expect(
      validateStyledRecipe(styled({ mode: "otro" }), steps, "bear"),
    ).toBeNull();
  });

  it("rechaza una narración que no es un objeto válido", () => {
    expect(validateStyledRecipe("no es json", steps, "bear")).toBeNull();
  });
});
