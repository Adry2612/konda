export type SourceInputMode = "url" | "text";

export type SocialPlatform = "tiktok" | "instagram";

export type SourceClassification =
  | { kind: "youtube"; url: string }
  | { kind: "social"; platform: SocialPlatform; url: string }
  | { kind: "text"; text: string }
  | {
      kind: "invalid";
      reason: "empty" | "not_url" | "unsupported_url" | "too_short";
    };

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "youtu.be",
  "www.youtu.be",
]);

const TIKTOK_HOSTS = new Set([
  "tiktok.com",
  "www.tiktok.com",
  "m.tiktok.com",
  "vm.tiktok.com",
  "vt.tiktok.com",
]);

const INSTAGRAM_HOSTS = new Set([
  "instagram.com",
  "www.instagram.com",
  "m.instagram.com",
  "instagr.am",
  "www.instagr.am",
]);

const TIKTOK_SHORT_HOSTS = new Set(["vm.tiktok.com", "vt.tiktok.com"]);
const INSTAGRAM_SHORT_HOSTS = new Set(["instagr.am", "www.instagr.am"]);

const MIN_TEXT_LENGTH = 20;

function isYouTubeVideo(url: URL): boolean {
  if (url.hostname.endsWith("youtu.be")) {
    return url.pathname.replace(/\//g, "").length > 0;
  }

  if (url.pathname === "/watch") {
    return Boolean(url.searchParams.get("v"));
  }

  return ["/shorts/", "/embed/", "/live/"].some((prefix) => {
    if (!url.pathname.startsWith(prefix)) {
      return false;
    }

    return url.pathname.slice(prefix.length).length > 0;
  });
}

function isTikTokVideo(url: URL): boolean {
  if (TIKTOK_SHORT_HOSTS.has(url.hostname)) {
    return url.pathname.replace(/\//g, "").length > 0;
  }

  return url.pathname.replace(/\//g, "").length > 0;
}

function isInstagramPost(url: URL): boolean {
  if (INSTAGRAM_SHORT_HOSTS.has(url.hostname)) {
    return url.pathname.replace(/\//g, "").length > 0;
  }

  return /\/(?:[^/]+\/)?(?:p|reel|tv)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname);
}

export function classifySource(
  raw: string,
  mode: SourceInputMode,
): SourceClassification {
  const value = raw.trim();

  if (mode === "text") {
    return value.length >= MIN_TEXT_LENGTH
      ? { kind: "text", text: value }
      : { kind: "invalid", reason: "too_short" };
  }

  if (!value) {
    return { kind: "invalid", reason: "empty" };
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return { kind: "invalid", reason: "not_url" };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { kind: "invalid", reason: "unsupported_url" };
  }

  const host = url.hostname.toLowerCase();

  if (YOUTUBE_HOSTS.has(host)) {
    return isYouTubeVideo(url)
      ? { kind: "youtube", url: value }
      : { kind: "invalid", reason: "unsupported_url" };
  }

  if (TIKTOK_HOSTS.has(host)) {
    return isTikTokVideo(url)
      ? { kind: "social", platform: "tiktok", url: value }
      : { kind: "invalid", reason: "unsupported_url" };
  }

  if (INSTAGRAM_HOSTS.has(host)) {
    return isInstagramPost(url)
      ? { kind: "social", platform: "instagram", url: value }
      : { kind: "invalid", reason: "unsupported_url" };
  }

  return { kind: "invalid", reason: "unsupported_url" };
}

