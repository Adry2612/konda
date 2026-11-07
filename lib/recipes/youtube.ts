const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "youtu.be",
]);

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const PATH_PREFIXES = ["shorts", "embed", "live", "v"];

/**
 * Deriva el identificador de un vídeo de YouTube a partir de las formas de URL
 * que guarda la ingesta. Devuelve `null` si la URL no es reconocible.
 */
export function youTubeVideoId(raw: string): string | null {
  let url: URL;

  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (!YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  if (host === "youtu.be") {
    const id = url.pathname.replace(/^\/+/, "").split("/")[0];

    return VIDEO_ID.test(id) ? id : null;
  }

  if (url.pathname === "/watch") {
    const id = url.searchParams.get("v") ?? "";

    return VIDEO_ID.test(id) ? id : null;
  }

  const segments = url.pathname.replace(/^\/+/, "").split("/");

  if (segments.length >= 2 && PATH_PREFIXES.includes(segments[0])) {
    return VIDEO_ID.test(segments[1]) ? segments[1] : null;
  }

  return null;
}

/** Los Shorts se graban en vertical; el reproductor debe respetarlo. */
export function isYouTubeShort(raw: string): boolean {
  try {
    const url = new URL(raw);

    return url.pathname.replace(/^\/+/, "").startsWith("shorts/");
  } catch {
    return false;
  }
}

export function youTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
}

export function youTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}`;
}
