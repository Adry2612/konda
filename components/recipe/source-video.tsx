import { SocialVideoPlayer } from "@/components/recipe/social-video-player";
import type { VideoSource } from "@/lib/recipes/video-source";
import { cn } from "@/lib/cn";

const ALLOW =
  "accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen";

/**
 * Reproductor de la fuente del vídeo. YouTube usa su embed oficial; TikTok e
 * Instagram comparten el reproductor nativo de `SocialVideoPlayer`, que carga
 * el archivo servido por `/api/media/stream`.
 */
export function SourceVideo({
  source,
  title,
  className,
  poster = null,
  externalLabel,
}: {
  source: VideoSource;
  title: string;
  className?: string;
  poster?: string | null;
  externalLabel?: string;
}) {
  if (source.platform === "tiktok" || source.platform === "instagram") {
    return (
      <SocialVideoPlayer
        className={className}
        externalLabel={externalLabel}
        externalUrl={source.externalUrl}
        platform={source.platform}
        portrait={source.portrait}
        poster={poster}
        src={`/api/media/stream?url=${encodeURIComponent(source.externalUrl)}`}
        title={title}
      />
    );
  }

  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-card border border-line bg-canvas",
        source.portrait ? "mx-auto aspect-[9/16] max-w-sm" : "aspect-video",
        className,
      )}
      data-platform={source.platform}
    >
      <iframe
        allow={ALLOW}
        allowFullScreen
        className="h-full w-full"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        src={source.embedUrl}
        title={title}
      />
    </div>
  );
}
