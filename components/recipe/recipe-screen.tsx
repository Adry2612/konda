import type { ReactNode } from "react";
import { SourceVideo } from "@/components/recipe/source-video";
import { cn } from "@/lib/cn";
import type { VideoSource } from "@/lib/recipes/video-source";

/**
 * Reproductor del detalle y de la revisión, con el mismo tamaño en ambas.
 * Cuando la plataforma no permite construir un embed, deja solo el enlace
 * externo en lugar de pintar un reproductor roto.
 */
export function RecipeVideo({
  source,
  title,
  externalUrl = null,
  externalLabel,
  poster = null,
}: {
  source: VideoSource | null;
  title: string;
  externalUrl?: string | null;
  externalLabel?: string;
  poster?: string | null;
}) {
  if (!source) {
    return externalUrl && externalLabel ? (
      <p className="text-sm">
        <a
          className="underline underline-offset-4 hover:text-ink"
          href={externalUrl}
          rel="noreferrer"
          target="_blank"
        >
          {externalLabel}
        </a>
      </p>
    ) : null;
  }

  return (
    <div
      className={cn("w-full", source.portrait && "mx-auto")}
      style={
        source.portrait
          ? { maxWidth: "min(100%, calc((100dvh - 8rem) * 9 / 16))" }
          : undefined
      }
    >
      <SourceVideo
        externalLabel={externalLabel}
        poster={poster}
        source={source}
        title={title}
      />
    </div>
  );
}

/**
 * Composición compartida por el detalle y la revisión: en escritorio, el vídeo
 * se fija a la izquierda y se centra en vertical, y el contenido se desplaza a
 * la derecha. Sin vídeo, todo ocupa una sola columna.
 */
export function RecipeScreen({
  video,
  header,
  children,
}: {
  video: ReactNode | null;
  header: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className={
        video
          ? "mt-6 xl:grid xl:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] xl:items-start xl:gap-x-12"
          : "mt-6"
      }
    >
      <header className={video ? "xl:col-start-2 xl:row-start-1" : undefined}>
        {header}
      </header>

      {video ? (
        <div className="mt-8 xl:fixed xl:inset-x-0 xl:top-16 xl:z-10 xl:mt-0 xl:h-[calc(100dvh-4rem)] xl:pointer-events-none">
          <div className="xl:mx-auto xl:flex xl:h-full xl:w-full xl:max-w-[88rem] xl:px-6">
            <div className="xl:flex xl:w-[calc((100%-3rem)*0.45)] xl:items-center">
              <div className="xl:pointer-events-auto xl:w-full">{video}</div>
            </div>
          </div>
        </div>
      ) : null}

      <div className={video ? "xl:col-start-2 xl:row-start-2" : undefined}>
        {children}
      </div>
    </div>
  );
}
