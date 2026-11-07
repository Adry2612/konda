"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useId, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import type { CoverCredit, CoverChoice } from "@/lib/media/cover";
import { coverCandidates, type CoverFrame } from "@/lib/media/youtube-covers";
import type { ImageCandidate } from "@/lib/media/search";

type FrameOption = {
  key: string;
  kind: "frame";
  frame: CoverFrame;
  src: string;
  proposed: boolean;
  altIndex: number;
};

type BankOption = {
  key: string;
  kind: "bank";
  candidate: ImageCandidate;
  src: string;
  proposed: boolean;
  altIndex: number;
};

type Option = FrameOption | BankOption;

export type CoverPickerProps = {
  title: string;
  sourceKind: "youtube" | "text";
  videoId: string | null;
  mainIngredient: string | null;
  value: CoverChoice | null;
  onChange: (choice: CoverChoice) => void;
  currentCover?: { url: string; credit: CoverCredit | null } | null;
};

/**
 * Rejilla de elección de portada. En un vídeo usa las cuatro imágenes que sirve
 * YouTube; en una receta de texto busca candidatas en Openverse y nunca asigna
 * ninguna sin que la persona la elija. Los fallos de carga ocultan la candidata
 * y, si la elegida falla, se propone la siguiente disponible.
 */
export function CoverPicker({
  title,
  sourceKind,
  videoId,
  mainIngredient,
  value,
  onChange,
  currentCover = null,
}: CoverPickerProps) {
  const t = useTranslations("cover");
  const groupName = useId();
  const [bankCandidates, setBankCandidates] = useState<ImageCandidate[] | null>(
    null,
  );
  const [searchFailed, setSearchFailed] = useState(false);
  const [failed, setFailed] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (sourceKind !== "text" || bankCandidates !== null) {
      return;
    }

    let cancelled = false;

    fetch("/api/media/search", {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title, mainIngredient }),
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`search_${response.status}`);
        }

        const payload = (await response.json()) as { candidates?: unknown };

        return Array.isArray(payload.candidates)
          ? (payload.candidates as ImageCandidate[])
          : [];
      })
      .then((candidates) => {
        if (!cancelled) {
          setBankCandidates(candidates);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBankCandidates([]);
          setSearchFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sourceKind, title, mainIngredient, bankCandidates]);

  const searching = sourceKind === "text" && bankCandidates === null;

  const videoOptions = useMemo<FrameOption[]>(
    () =>
      videoId
        ? coverCandidates(videoId).map((candidate, index) => ({
            key: `frame:${candidate.frame}`,
            kind: "frame" as const,
            frame: candidate.frame,
            src: candidate.url,
            proposed: candidate.frame === "maxres",
            altIndex: index + 1,
          }))
        : [],
    [videoId],
  );

  const textOptions = useMemo<BankOption[]>(
    () =>
      (bankCandidates ?? [])
        .map((candidate, index) => ({
          key: `bank:${candidate.id}`,
          kind: "bank" as const,
          candidate,
          src: candidate.thumbnailUrl,
          proposed: false,
          altIndex: index + 1,
        }))
        .filter((option) => !failed.has(option.key)),
    [bankCandidates, failed],
  );

  const options: Option[] =
    sourceKind === "text"
      ? textOptions
      : videoOptions.filter((option) => !failed.has(option.key));

  function isSelected(option: Option): boolean {
    if (option.kind === "frame") {
      return value?.kind === "frame" && value.frame === option.frame;
    }

    return value?.kind === "bank" && value.candidateId === option.candidate.id;
  }

  function handleFailure(option: Option) {
    const nextFailed = new Set(failed).add(option.key);

    setFailed(nextFailed);

    if (option.kind === "frame" && value?.kind === "frame") {
      if (value.frame === option.frame) {
        const next = videoOptions.find(
          (candidate) => !nextFailed.has(candidate.key),
        );

        onChange(
          next
            ? { kind: "frame", frame: next.frame }
            : { kind: "none" },
        );
      }

      return;
    }

    if (option.kind === "bank" && value?.kind === "bank") {
      if (value.candidateId === option.candidate.id) {
        const next = (bankCandidates ?? []).find(
          (candidate) => !nextFailed.has(`bank:${candidate.id}`),
        );

        onChange(
          next
            ? { kind: "bank", candidateId: next.id }
            : { kind: "none" },
        );
      }
    }
  }

  const noneSelected = value?.kind === "none";

  return (
    <fieldset className="min-w-0">
      <legend className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
        {sourceKind === "text" ? t("textQuestion") : t("videoQuestion")}
      </legend>

      {searching ? (
        <p className="mt-2 text-xs text-ink-muted" role="status">
          {t("searching")}
        </p>
      ) : null}

      {!searching && searchFailed ? (
        <p className="mt-2 text-xs text-ink-muted" role="status">
          {t("unavailable")}
        </p>
      ) : null}

      {!searching && !searchFailed && options.length === 0 ? (
        <p className="mt-2 text-xs text-ink-muted">{t("empty")}</p>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {options.map((option) => {
          const selected = isSelected(option);

          return (
            <label className="group relative block cursor-pointer" key={option.key}>
              <input
                checked={selected}
                className="peer sr-only"
                name={groupName}
                onChange={() => {
                  onChange(
                    option.kind === "frame"
                      ? { kind: "frame", frame: option.frame }
                      : { kind: "bank", candidateId: option.candidate.id },
                  );
                }}
                type="radio"
                value={option.key}
              />
              <span className="block overflow-hidden rounded-control border border-line bg-raised transition-colors peer-checked:border-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas">
                <span className="relative block aspect-video overflow-hidden">
                  <img
                    alt={t("candidateAlt", {
                      index: option.altIndex,
                      title,
                    })}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    onError={() => handleFailure(option)}
                    src={option.src}
                  />
                  {option.proposed ? (
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-ink px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-canvas">
                      {t("proposed")}
                    </span>
                  ) : null}
                  {selected ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 border-2 border-ink"
                    />
                  ) : null}
                </span>
                {option.kind === "bank" ? (
                  <span className="block px-2 py-1.5 text-[10px] leading-tight text-ink-muted">
                    {t("attribution", {
                      author: option.candidate.author,
                      license: option.candidate.license,
                    })}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}

        <label className="group relative block cursor-pointer">
          <input
            checked={noneSelected}
            className="peer sr-only"
            name={groupName}
            onChange={() => onChange({ kind: "none" })}
            type="radio"
            value="none"
          />
          <span
            className={cn(
              "grid min-h-24 place-items-center rounded-control border border-line px-3 py-4 text-center text-sm text-ink transition-colors",
              "peer-checked:border-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas",
            )}
          >
            <span>
              {t("none")}
              {sourceKind === "youtube" ? (
                <span className="mt-1 block text-[10px] leading-tight text-ink-muted">
                  {t("noneVideoHint")}
                </span>
              ) : null}
            </span>
          </span>
        </label>
      </div>

      {currentCover?.credit ? (
        <div className="mt-4 flex items-center gap-3 border-t border-line pt-3">
          <img
            alt={t("currentAlt", { title })}
            className="h-14 w-24 rounded-control border border-line object-cover"
            src={currentCover.url}
          />
          <div className="min-w-0 text-xs text-ink-muted">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em]">
              {t("current")}
            </p>
            <p className="mt-1 truncate">
              {t("attribution", {
                author: currentCover.credit.author,
                license: currentCover.credit.license,
              })}
            </p>
          </div>
        </div>
      ) : null}
    </fieldset>
  );
}
