"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { cn } from "@/lib/cn";
import type { GlossaryEntry } from "@/lib/glossary/catalog";
import { annotateText } from "@/lib/glossary/matcher";
import type { Locale } from "@/lib/i18n/config";
import { TermPopover, type TermAnchor } from "./term-popover";

const OPEN_EVENT = "konda:glossary-open";

type OpenState = {
  key: string;
  entry: GlossaryEntry;
  anchor: TermAnchor;
};

function anchorFrom(element: HTMLElement): TermAnchor {
  const rect = element.getBoundingClientRect();

  return { top: rect.top, bottom: rect.bottom, left: rect.left };
}

/**
 * Texto de receta con los términos del lexicón anotados. Solo envuelve las
 * coincidencias en botones: el texto visible y el que se copia no cambian.
 */
export function AnnotatedText({
  text,
  tone = "default",
}: {
  text: string;
  tone?: "default" | "deep";
}) {
  const locale = useLocale() as Locale;
  const instanceId = useId();
  const segments = useMemo(() => annotateText(text, locale), [text, locale]);
  const [open, setOpen] = useState<OpenState | null>(null);
  const openKey = useRef<string | null>(null);
  const hoverOpenTimer = useRef<number | null>(null);
  const hoverCloseTimer = useRef<number | null>(null);

  function clearTimers() {
    if (hoverOpenTimer.current !== null) {
      window.clearTimeout(hoverOpenTimer.current);
      hoverOpenTimer.current = null;
    }

    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
  }

  useEffect(() => {
    return () => {
      if (hoverOpenTimer.current !== null) {
        window.clearTimeout(hoverOpenTimer.current);
      }

      if (hoverCloseTimer.current !== null) {
        window.clearTimeout(hoverCloseTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    function handleOtherTerm(event: Event) {
      const key = (event as CustomEvent<string>).detail;

      if (key !== openKey.current) {
        setOpen(null);
      }
    }

    window.addEventListener(OPEN_EVENT, handleOtherTerm);

    return () => window.removeEventListener(OPEN_EVENT, handleOtherTerm);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleScroll() {
      setOpen(null);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(null);
      }
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as HTMLElement | null;

      if (
        target?.closest("[data-glossary-term]") ||
        target?.closest("[data-glossary-popover]")
      ) {
        return;
      }

      setOpen(null);
    }

    window.addEventListener("scroll", handleScroll, true);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      window.removeEventListener("scroll", handleScroll, true);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  function openTerm(
    key: string,
    entry: GlossaryEntry,
    element: HTMLElement,
  ) {
    clearTimers();
    openKey.current = key;
    setOpen({ key, entry, anchor: anchorFrom(element) });
    window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: key }));
  }

  function scheduleOpen(
    key: string,
    entry: GlossaryEntry,
    element: HTMLElement,
  ) {
    clearTimers();
    hoverOpenTimer.current = window.setTimeout(
      () => openTerm(key, entry, element),
      120,
    );
  }

  function scheduleClose() {
    clearTimers();
    hoverCloseTimer.current = window.setTimeout(() => setOpen(null), 220);
  }

  function cancelClose() {
    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
  }

  return (
    <>
      {segments.map((segment, index) => {
        if (!segment.entry) {
          return <span key={index}>{segment.text}</span>;
        }

        const entry = segment.entry;
        const key = `${instanceId}-${index}`;
        const expanded = open?.key === key;
        const panelId = `${key}-panel`;

        return (
          <button
            aria-controls={panelId}
            aria-describedby={expanded ? panelId : undefined}
            aria-expanded={expanded}
            className={cn(
              "glossary-term cursor-help rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
              tone === "deep"
                ? "glossary-term-on-deep focus-visible:ring-accent-deep focus-visible:ring-offset-accent-ink"
                : "focus-visible:ring-accent focus-visible:ring-offset-canvas",
            )}
            data-glossary-term=""
            key={key}
            onBlur={(event) => {
              const next = event.relatedTarget as HTMLElement | null;

              if (!next?.closest("[data-glossary-popover]")) {
                setOpen(null);
              }
            }}
            onClick={(event) =>
              openTerm(key, entry, event.currentTarget)
            }
            onFocus={(event) => openTerm(key, entry, event.currentTarget)}
            onMouseEnter={(event) =>
              scheduleOpen(key, entry, event.currentTarget)
            }
            onMouseLeave={scheduleClose}
            type="button"
          >
            {segment.text}
          </button>
        );
      })}

      {open ? (
        <TermPopover
          anchor={open.anchor}
          entry={open.entry}
          id={`${open.key}-panel`}
          locale={locale}
          onClose={() => setOpen(null)}
          onPointerEnter={cancelClose}
          onPointerLeave={scheduleClose}
        />
      ) : null}
    </>
  );
}
