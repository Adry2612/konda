import { isCoverFrame, type CoverFrame } from "@/lib/media/youtube-covers";
import type { ImageCandidate } from "@/lib/media/search";

/** Atribución de una imagen de banco, tal como se guarda en `cover_credit`. */
export type CoverCredit = {
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
};

/**
 * Elección de portada de un borrador o de una receta guardada. Las recetas de
 * vídeo guardan solo la variante; las de banco se descargan y se suben al
 * almacenamiento al confirmar.
 */
export type CoverChoice =
  | { kind: "frame"; frame: CoverFrame }
  | { kind: "bank"; candidateId: string }
  | { kind: "none" };

export function isCoverCredit(value: unknown): value is CoverCredit {
  if (!value || typeof value !== "object") {
    return false;
  }

  const credit = value as Record<string, unknown>;

  return (
    typeof credit.author === "string" &&
    typeof credit.license === "string" &&
    typeof credit.licenseUrl === "string" &&
    typeof credit.sourceUrl === "string"
  );
}

export function isCoverCandidateId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9-]{8,64}$/.test(value);
}

/** Valida una elección recibida del cliente antes de tocar la base de datos. */
export function parseCoverChoice(raw: unknown): CoverChoice | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const choice = raw as Record<string, unknown>;

  if (choice.kind === "frame" && isCoverFrame(choice.frame)) {
    return { kind: "frame", frame: choice.frame };
  }

  if (choice.kind === "bank" && isCoverCandidateId(choice.candidateId)) {
    return { kind: "bank", candidateId: choice.candidateId };
  }

  if (choice.kind === "none") {
    return { kind: "none" };
  }

  return null;
}

export function coverCreditFromCandidate(
  candidate: ImageCandidate,
): CoverCredit {
  return {
    author: candidate.author,
    license: candidate.license,
    licenseUrl: candidate.licenseUrl,
    sourceUrl: candidate.sourceUrl,
  };
}

/**
 * URL pública de una portada guardada. Normaliza las barras para que una base
 * con barra final no genere `//storage` y rompa la imagen.
 */
export function coverPublicUrl(
  base: string | undefined,
  path: string | null,
): string | null {
  const normalisedBase = base?.trim().replace(/\/+$/, "");
  const normalisedPath = path?.trim().replace(/^\/+/, "");

  if (!normalisedBase || !normalisedPath) {
    return null;
  }

  return `${normalisedBase}/storage/v1/object/public/recipe-covers/${normalisedPath}`;
}
