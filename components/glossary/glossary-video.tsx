"use client";

import { Play, X } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import type { GlossaryVideo as GlossaryVideoData } from "@/lib/glossary/catalog";
import type { Locale } from "@/lib/i18n/config";

function formatVideoTime(value: number): string {
  const total = Math.max(0, Math.floor(value));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Ejemplo en vídeo de una técnica. La miniatura es ligera; el iframe de
 * YouTube solo se carga cuando la persona abre el vídeo.
 */
export function GlossaryVideo({
  video,
  locale,
}: {
  video: GlossaryVideoData;
  locale: Locale;
}) {
  const t = useTranslations("glossary");
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const title = video.title[locale];
  const start = video.startSeconds ?? 0;
  const end = video.endSeconds;
  const embedParams = new URLSearchParams({
    autoplay: "1",
    rel: "0",
  });

  if (start > 0) {
    embedParams.set("start", String(start));
  }

  if (typeof end === "number" && end > start) {
    embedParams.set("end", String(end));
  }

  const embedUrl = `https://www.youtube-nocookie.com/embed/${video.id}?${embedParams.toString()}`;
  const youtubeUrl =
    start > 0
      ? `https://www.youtube.com/watch?v=${video.id}&t=${start}s`
      : `https://www.youtube.com/watch?v=${video.id}`;

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    closeRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) {
        return;
      }

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])',
        ),
      );

      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        aria-label={t("playExample", { title })}
        className="group mt-4 block w-full max-w-md overflow-hidden rounded-card border border-line bg-surface text-left transition-colors hover:border-accent-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        onClick={() => setOpen(true)}
        ref={triggerRef}
        type="button"
      >
        <span className="relative block aspect-video w-full overflow-hidden bg-raised">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt=""
            className="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
            loading="lazy"
            src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
          />
          <span className="absolute inset-0 grid place-items-center bg-ink/20">
            <span className="grid size-12 place-items-center rounded-full border border-canvas/30 bg-ink/80 text-canvas">
              <Play aria-hidden="true" size={20} weight="fill" />
            </span>
          </span>
        </span>
        <span className="block p-3">
          <span className="block text-sm font-medium text-ink">{title}</span>
          <span className="mt-1 block text-xs text-ink-muted">
            {t("videoCredit", { author: video.author })}
            {start > 0
              ? ` · ${
                  typeof end === "number" && end > start
                    ? t("videoRange", {
                        start: formatVideoTime(start),
                        end: formatVideoTime(end),
                      })
                    : t("videoFrom", { time: formatVideoTime(start) })
                }`
              : null}
          </span>
        </span>
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4"
              onClick={close}
            >
              <div
                aria-label={title}
                aria-modal="true"
                className="w-full max-w-3xl rounded-card border border-line bg-canvas p-4"
                onClick={(event) => event.stopPropagation()}
                ref={panelRef}
                role="dialog"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                      {t("videoLabel")}
                    </p>
                    <p className="mt-1 break-words font-display text-xl leading-tight text-ink">
                      {title}
                    </p>
                  </div>
                  <button
                    aria-label={t("closeVideo")}
                    className="grid size-11 shrink-0 place-items-center rounded-control text-ink-muted transition-colors hover:bg-raised hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    onClick={close}
                    ref={closeRef}
                    type="button"
                  >
                    <X aria-hidden="true" size={20} />
                  </button>
                </div>

                <div className="mt-3 aspect-video w-full overflow-hidden rounded-control bg-ink">
                  <iframe
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="h-full w-full"
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    src={embedUrl}
                    title={title}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-ink-muted">
                    {t("videoCredit", { author: video.author })}
                    {start > 0
                      ? ` · ${
                          typeof end === "number" && end > start
                            ? t("videoRange", {
                                start: formatVideoTime(start),
                                end: formatVideoTime(end),
                              })
                            : t("videoFrom", { time: formatVideoTime(start) })
                        }`
                      : null}
                  </p>
                  <a
                    className="text-xs text-ink underline underline-offset-4 hover:text-accent-ink"
                    href={youtubeUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {t("openVideo")}
                  </a>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
