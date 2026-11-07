import type { SocialPlatform } from "@/lib/ingestion/source";
import {
  isYouTubeShort,
  youTubeEmbedUrl,
  youTubeVideoId,
} from "@/lib/recipes/youtube";

export type VideoPlatform = "youtube" | SocialPlatform;

export type VideoSource = {
  platform: VideoPlatform;
  id: string;
  embedUrl: string;
  externalUrl: string;
  portrait: boolean;
};

const TIKTOK_VIDEO = /\/video\/(\d+)/;
const INSTAGRAM_POST =
  /\/(?:[^/]+\/)?(p|reel|tv)\/([A-Za-z0-9_-]+)\/?$/;

function hostOf(url: URL): string {
  return url.hostname.toLowerCase().replace(/^www\./, "");
}

/**
 * Deriva el reproductor y el enlace externo de una receta de vídeo. Devuelve
 * `null` cuando la URL no permite construir un embed fiable; la vista mantiene
 * entonces solo el enlace externo.
 */
export function videoSourceFromUrl(raw: string): VideoSource | null {
  let url: URL;

  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return null;
  }

  const host = hostOf(url);

  if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtube-nocookie.com" ||
    host === "youtu.be"
  ) {
    const id = youTubeVideoId(raw);

    return id
      ? {
          platform: "youtube",
          id,
          embedUrl: youTubeEmbedUrl(id),
          externalUrl: raw,
          portrait: isYouTubeShort(raw),
        }
      : null;
  }

  if (host === "tiktok.com" || host === "m.tiktok.com") {
    const match = TIKTOK_VIDEO.exec(url.pathname);

    return match
      ? {
          platform: "tiktok",
          id: match[1],
          embedUrl: `https://www.tiktok.com/embed/v2/${match[1]}`,
          externalUrl: raw,
          portrait: true,
        }
      : null;
  }

  if (host === "instagram.com" || host === "m.instagram.com") {
    const match = INSTAGRAM_POST.exec(url.pathname);

    if (!match) {
      return null;
    }

    const [, type, shortcode] = match;

    return {
      platform: "instagram",
      id: shortcode,
      embedUrl: `https://www.instagram.com/${type}/${shortcode}/embed/`,
      externalUrl: `https://www.instagram.com/${type}/${shortcode}/`,
      portrait: true,
    };
  }

  return null;
}
