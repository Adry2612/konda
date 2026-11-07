"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import type { GlossaryEntry } from "@/lib/glossary/catalog";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/cn";

export type TermAnchor = {
  top: number;
  bottom: number;
  left: number;
};

export type TermPopoverProps = {
  anchor: TermAnchor;
  entry: GlossaryEntry;
  id: string;
  locale: Locale;
  onClose: () => void;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
};

const PANEL_WIDTH = 288;
const PANEL_MARGIN = 8;
const PANEL_ESTIMATED_HEIGHT = 220;

function isCoarseOrNarrow(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return (
    window.matchMedia("(pointer: coarse)").matches ||
    window.innerWidth < 640
  );
}

function desktopPosition(anchor: TermAnchor) {
  const left = Math.min(
    Math.max(PANEL_MARGIN, anchor.left),
    Math.max(PANEL_MARGIN, window.innerWidth - PANEL_WIDTH - PANEL_MARGIN),
  );
  const below = anchor.bottom + PANEL_MARGIN;
  const fitsBelow =
    below + PANEL_ESTIMATED_HEIGHT <= window.innerHeight;

  return {
    left,
    top: fitsBelow
      ? below
      : Math.max(PANEL_MARGIN, anchor.top - PANEL_ESTIMATED_HEIGHT - 8),
    width: PANEL_WIDTH,
  };
}

export function TermPopover({
  anchor,
  entry,
  id,
  locale,
  onClose,
  onPointerEnter,
  onPointerLeave,
}: TermPopoverProps) {
  const t = useTranslations("glossary");
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [mobile, setMobile] = useState(false);
  const [position, setPosition] = useState(() => desktopPosition(anchor));

  useEffect(() => {
    function update() {
      setMobile(isCoarseOrNarrow());
      setPosition(desktopPosition(anchor));
    }

    update();
    window.addEventListener("resize", update);

    return () => window.removeEventListener("resize", update);
  }, [anchor]);

  useEffect(() => {
    if (mobile) {
      closeRef.current?.focus();
    }
  }, [mobile]);

  useEffect(() => {
    if (!mobile) {
      return;
    }

    function trapFocus(event: KeyboardEvent) {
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

    document.addEventListener("keydown", trapFocus);

    return () => document.removeEventListener("keydown", trapFocus);
  }, [mobile]);

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <>
      {mobile ? (
        <button
          aria-label={t("close")}
          className="fixed inset-0 z-40 cursor-default bg-ink/40"
          onClick={onClose}
          type="button"
        />
      ) : null}

      <div
        aria-label={t("definitionOf", { term: entry.term[locale] })}
        className={cn(
          "z-50 border border-line bg-canvas",
          mobile
            ? "fixed inset-x-0 bottom-0 rounded-t-card p-5"
            : "fixed rounded-card p-4 ring-1 ring-ink/10",
        )}
        data-glossary-popover=""
        id={id}
        onMouseEnter={onPointerEnter}
        onMouseLeave={onPointerLeave}
        ref={panelRef}
        role="dialog"
        style={mobile ? undefined : position}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
              {t(`type.${entry.type}`)}
            </p>
            <p className="mt-1 break-words font-display text-xl leading-tight tracking-[-0.02em] text-ink">
              {entry.term[locale]}
            </p>
          </div>

          <button
            aria-label={t("close")}
            className="grid size-11 shrink-0 place-items-center rounded-control text-lg text-ink-muted transition-colors hover:bg-raised hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onClick={onClose}
            ref={closeRef}
            type="button"
          >
            ×
          </button>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {entry.definition[locale]}
        </p>

        {entry.video ? (
          <p className="mt-2 text-xs text-ink-muted">{t("videoHint")}</p>
        ) : null}

        <Link
          className="mt-3 inline-flex min-h-11 items-center text-sm text-ink underline underline-offset-4 hover:text-accent-ink"
          href={`/glossary#${entry.id}`}
          onClick={onClose}
        >
          {t("openEntry")}
        </Link>
      </div>
    </>,
    document.body,
  );
}
