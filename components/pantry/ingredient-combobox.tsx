"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { cn } from "@/lib/cn";
import {
  buildIngredientSuggestions,
  type IngredientHistoryItem,
  type IngredientSuggestion,
} from "@/lib/ingredients/suggestions";

export type IngredientComboboxProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  history: IngredientHistoryItem[];
  onChange: (value: string) => void;
};

export function IngredientCombobox({
  id,
  label,
  placeholder,
  value,
  history,
  onChange,
}: IngredientComboboxProps) {
  const t = useTranslations("pantry");
  const locale = useLocale();
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const suggestions = useMemo(
    () =>
      buildIngredientSuggestions({
        query: value,
        locale: locale === "en" ? "en" : "es",
        history,
      }),
    [history, locale, value],
  );

  const expanded = open && suggestions.length > 0;

  function choose(suggestion: IngredientSuggestion) {
    onChange(suggestion.name);
    setOpen(false);
    setActiveIndex(0);
    inputRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }

    if (event.key === "Tab") {
      setOpen(false);
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (suggestions.length === 0) {
        return;
      }

      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => {
        if (event.key === "ArrowDown") {
          return Math.min(current + 1, suggestions.length - 1);
        }

        return Math.max(current - 1, 0);
      });
      return;
    }

    if (event.key === "Enter" && expanded) {
      event.preventDefault();
      choose(suggestions[activeIndex] ?? suggestions[0]);
    }
  }

  return (
    <div className="min-w-0 space-y-1.5">
      <label
        className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
        htmlFor={id}
      >
        {label}
      </label>

      <div className="relative">
        <input
          aria-activedescendant={
            expanded ? `${listboxId}-${activeIndex}` : undefined
          }
          aria-autocomplete="list"
          aria-controls={expanded ? listboxId : undefined}
          aria-expanded={expanded}
          autoComplete="off"
          className="h-10 w-full rounded-control border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          id={id}
          onBlur={() => setOpen(false)}
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(true);
            setActiveIndex(0);
          }}
          onFocus={() => {
            if (value.trim()) {
              setOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          ref={inputRef}
          role="combobox"
          type="text"
          value={value}
        />

        {expanded ? (
          <ul
            aria-label={t("suggestionsLabel")}
            className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-control border border-line bg-surface py-1 shadow-none"
            id={listboxId}
            role="listbox"
          >
            {suggestions.map((suggestion, index) => (
              <li
                aria-selected={index === activeIndex}
                className={cn(
                  "min-h-11 cursor-pointer px-3 py-2.5 text-sm",
                  index === activeIndex
                    ? "bg-raised text-ink"
                    : "text-ink-muted hover:bg-raised hover:text-ink",
                )}
                id={`${listboxId}-${index}`}
                key={`${suggestion.source}-${suggestion.normalizedName}`}
                onClick={() => choose(suggestion)}
                onMouseDown={(event) => event.preventDefault()}
                role="option"
              >
                {suggestion.name}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
