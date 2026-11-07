export const COVER_FRAMES = ["maxres", "hq1", "hq2", "hq3"] as const;

export type CoverFrame = (typeof COVER_FRAMES)[number];

export type CoverCandidate = {
  frame: CoverFrame;
  url: string;
};

const FRAME_FILES: Record<CoverFrame, string> = {
  maxres: "maxresdefault.jpg",
  hq1: "hq1.jpg",
  hq2: "hq2.jpg",
  hq3: "hq3.jpg",
};

/** Cascada para cuando una variante no existe (vídeos antiguos o de baja resolución). */
const FALLBACK_FILES = [
  "maxresdefault.jpg",
  "sddefault.jpg",
  "hqdefault.jpg",
  "mqdefault.jpg",
];

export function isCoverFrame(value: unknown): value is CoverFrame {
  return (
    typeof value === "string" &&
    (COVER_FRAMES as readonly string[]).includes(value)
  );
}

function youTubeFile(videoId: string, file: string): string {
  return `https://i.ytimg.com/vi/${videoId}/${file}`;
}

export function coverUrlForFrame(videoId: string, frame: CoverFrame): string {
  return youTubeFile(videoId, FRAME_FILES[frame]);
}

export function coverCandidates(videoId: string): CoverCandidate[] {
  return COVER_FRAMES.map((frame) => ({
    frame,
    url: coverUrlForFrame(videoId, frame),
  }));
}

export function coverFallbackUrls(videoId: string): string[] {
  return FALLBACK_FILES.map((file) => youTubeFile(videoId, file));
}

/**
 * Orden de carga de una portada de vídeo: primero la variante elegida (o
 * `maxres` si no hay ninguna) y después la cascada de respaldo, sin repetir.
 */
export function coverSources(
  videoId: string,
  frame: CoverFrame | null | undefined,
): string[] {
  const primary = frame ? [coverUrlForFrame(videoId, frame)] : [];
  return [...new Set([...primary, ...coverFallbackUrls(videoId)])];
}
