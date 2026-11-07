"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { PantryItem } from "@/lib/pantry/queries";
import { addPantryItem, deletePantryItem, updatePantryItem } from "./actions";

export function PantryManager({ items }: { items: PantryItem[] }) {
  const t = useTranslations("pantry");
  const router = useRouter();
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQuantity, setEditQuantity] = useState("");

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const result = await addPantryItem({ name, quantity, unit });

      if (!result.ok) {
        setError(
          result.error === "invalid_name"
            ? t("invalidName")
            : result.error === "invalid_quantity"
              ? t("invalidQuantity")
              : t("saveFailed"),
        );
        return;
      }

      setName("");
      setQuantity("");
      setUnit("");
      router.refresh();
    } catch {
      setError(t("saveFailed"));
    } finally {
      setPending(false);
    }
  }

  async function handleUpdate(id: string) {
    setError(null);
    setPending(true);

    try {
      const result = await updatePantryItem({ id, quantity: editQuantity });

      if (!result.ok) {
        setError(t("saveFailed"));
        return;
      }

      setEditingId(null);
      router.refresh();
    } catch {
      setError(t("saveFailed"));
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setPending(true);

    try {
      const result = await deletePantryItem(id);

      if (!result.ok) {
        setError(t("deleteFailed"));
        return;
      }

      router.refresh();
    } catch {
      setError(t("deleteFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
        {t("itemsTitle")}
      </h2>

      <form className="mt-4 space-y-3" onSubmit={handleAdd}>
        <div className="grid gap-3 sm:grid-cols-[1fr_5rem_5rem]">
          <div className="space-y-1.5">
            <label
              className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
              htmlFor="pantry-name"
            >
              {t("nameLabel")}
            </label>
            <input
              autoComplete="off"
              className="h-10 w-full rounded-control border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted/60"
              id="pantry-name"
              onChange={(event) => setName(event.target.value)}
              placeholder={t("namePlaceholder")}
              value={name}
            />
          </div>

          <div className="space-y-1.5">
            <label
              className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
              htmlFor="pantry-quantity"
            >
              {t("quantityLabel")}
            </label>
            <input
              className="h-10 w-full rounded-control border border-line bg-canvas px-3 font-mono text-sm text-ink"
              id="pantry-quantity"
              inputMode="decimal"
              onChange={(event) => setQuantity(event.target.value)}
              placeholder="—"
              value={quantity}
            />
          </div>

          <div className="space-y-1.5">
            <label
              className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
              htmlFor="pantry-unit"
            >
              {t("unitLabel")}
            </label>
            <input
              autoComplete="off"
              className="h-10 w-full rounded-control border border-line bg-canvas px-3 text-sm text-ink"
              id="pantry-unit"
              onChange={(event) => setUnit(event.target.value)}
              placeholder={t("unitPlaceholder")}
              value={unit}
            />
          </div>
        </div>

        {error ? (
          <p
            className="rounded-control border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <Button disabled={pending} size="sm" type="submit">
          {t("add")}
        </Button>
      </form>

      {items.length === 0 ? (
        <p className="mt-6 text-sm text-ink-muted">{t("emptyItems")}</p>
      ) : (
        <ul className="mt-6">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-2.5 last:border-0"
            >
              <span className="text-sm text-ink">{item.name}</span>

              <div className="flex items-center gap-2">
                {editingId === item.id ? (
                  <>
                    <input
                      aria-label={t("quantityLabel")}
                      className={cn(
                        "h-8 w-20 rounded-control border border-line bg-canvas px-2 font-mono text-xs text-ink",
                      )}
                      inputMode="decimal"
                      onChange={(event) => setEditQuantity(event.target.value)}
                      value={editQuantity}
                    />
                    <Button
                      disabled={pending}
                      onClick={() => handleUpdate(item.id)}
                      size="sm"
                      type="button"
                      variant="secondary"
                    >
                      {t("save")}
                    </Button>
                    <Button
                      onClick={() => setEditingId(null)}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      {t("cancel")}
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-xs text-ink-muted">
                      {item.quantity !== null
                        ? `${item.quantity}${item.unit ? ` ${item.unit}` : ""}`
                        : (item.unit ?? "—")}
                    </span>
                    <Button
                      onClick={() => {
                        setEditingId(item.id);
                        setEditQuantity(
                          item.quantity === null ? "" : String(item.quantity),
                        );
                      }}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      {t("edit")}
                    </Button>
                    <Button
                      disabled={pending}
                      onClick={() => handleDelete(item.id)}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      {t("delete")}
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
