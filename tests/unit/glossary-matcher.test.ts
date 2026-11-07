import { describe, expect, it } from "vitest";
import { annotateText } from "@/lib/glossary/matcher";

function annotated(text: string, locale: "es" | "en" = "es") {
  return annotateText(text, locale).filter((segment) => segment.entry);
}

function reconstruct(text: string, locale: "es" | "en" = "es") {
  return annotateText(text, locale)
    .map((segment) => segment.text)
    .join("");
}

describe("matcher del glosario", () => {
  it("anota un término con acentos y mayúsculas", () => {
    const matches = annotated("Cocina al BAÑO MARÍA durante 20 minutos.");

    expect(matches).toHaveLength(1);
    expect(matches[0].text).toBe("al BAÑO MARÍA");
    expect(matches[0].entry?.id).toBe("bano-maria");
  });

  it("anota una expresión de varias palabras una sola vez", () => {
    const matches = annotated("Prepara el mise en place antes de empezar.");

    expect(matches).toHaveLength(1);
    expect(matches[0].text).toBe("mise en place");
    expect(matches[0].entry?.id).toBe("mise-en-place");
  });

  it("usa los alias declarados", () => {
    const matches = annotated("Añade el salteado de verduras.");

    expect(matches).toHaveLength(1);
    expect(matches[0].text).toBe("salteado");
    expect(matches[0].entry?.id).toBe("saltear");
  });

  it("prioriza la coincidencia más larga sin anidar", () => {
    const matches = annotated("Sweat slowly the onions.", "en");

    expect(matches).toHaveLength(1);
    expect(matches[0].text).toBe("Sweat slowly");
    expect(matches[0].entry?.id).toBe("pochar");
  });

  it("no anota términos dentro de una URL", () => {
    const matches = annotated(
      "Mira https://example.com/saltear/receta para más detalles.",
    );

    expect(matches).toHaveLength(0);
  });

  it("no anota términos dentro de una dirección de correo", () => {
    const matches = annotated("Escribe a saltear@example.com si tienes dudas.");

    expect(matches).toHaveLength(0);
  });

  it("anota textos en español aunque el locale sea inglés", () => {
    const matches = annotated("Deja reposar la masa.", "en");

    expect(matches).toHaveLength(1);
    expect(matches[0].entry?.id).toBe("reposar");
  });

  it("no marca palabras que no están en el catálogo", () => {
    const matches = annotated("Pela la cebolla y corta el pollo.");

    expect(matches).toHaveLength(0);
  });

  it("conserva exactamente el texto original", () => {
    const texts = [
      "Saltea la cebolla en juliana y deja reposar.",
      "Cocina al baño maría sin que hierva.",
      "https://example.com/saltear y saltear@example.com",
      "Texto sin ningún término conocido.",
    ];

    for (const text of texts) {
      expect(reconstruct(text)).toBe(text);
      expect(reconstruct(text, "en")).toBe(text);
    }
  });

  it("devuelve los índices del texto original", () => {
    const text = "Saltea la cebolla.";
    const matches = annotated(text);

    expect(matches[0]?.text).toBe("Saltea");
    expect(text.slice(0, matches[0]?.text.length ?? 0)).toBe("Saltea");
  });

  it("no anota términos dentro de compuestos unidos por guion o guion bajo", () => {
    expect(annotated("Coca-Cola")).toHaveLength(0);
    expect(annotated("coca_cola")).toHaveLength(0);
    expect(annotated("cola-de-caballo")).toHaveLength(0);
  });

  it("anota un término pegado a puntuación normal", () => {
    const matches = annotated("colar, luego servir.");

    expect(matches).toHaveLength(1);
    expect(matches[0].text).toBe("colar");
    expect(matches[0].entry?.id).toBe("colar");
  });

  it("protege las marcas de la lista explícita", () => {
    expect(annotated("Coca Cola")).toHaveLength(0);
    expect(annotated("Coca-Cola")).toHaveLength(0);
  });

  it("retira cola como alias de colar y conserva las formas inequívocas", () => {
    expect(annotated("la cola del pescado")).toHaveLength(0);

    const colado = annotated("deja el caldo colado");
    expect(colado).toHaveLength(1);
    expect(colado[0].entry?.id).toBe("colar");

    const colada = annotated("pasa la colada");
    expect(colada).toHaveLength(1);
    expect(colada[0].entry?.id).toBe("colar");
  });

  it("anota los términos clásicos nuevos en español", () => {
    const cases = [
      ["mirepoix", "mirepoix"],
      ["mirapoix", "mirepoix"],
      ["macedonia", "macedonia"],
      ["batonnet", "batonnet"],
      ["tourné", "tourne"],
      ["paysanne", "paysanne"],
    ] as const;

    for (const [text, id] of cases) {
      const matches = annotated(`Prepara ${text}.`);

      expect(matches, text).toHaveLength(1);
      expect(matches[0].entry?.id, text).toBe(id);
    }
  });

  it("anota las formas inglesas de los cortes nuevos", () => {
    const cases = [
      ["macédoine", "macedonia"],
      ["macedoine", "macedonia"],
      ["batonnet", "batonnet"],
      ["tourné", "tourne"],
      ["paysanne", "paysanne"],
    ] as const;

    for (const [text, id] of cases) {
      const matches = annotated(`Prepare the ${text}.`, "en");

      expect(matches, text).toHaveLength(1);
      expect(matches[0].entry?.id, text).toBe(id);
    }
  });

  it("conserva el texto al anotar los términos nuevos", () => {
    const text =
      "El mirepoix y la macedonia se cortan en batonnet, tourné y paysanne.";

    expect(reconstruct(text)).toBe(text);
    expect(reconstruct(text, "en")).toBe(text);
  });
});
