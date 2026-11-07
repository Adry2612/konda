import { useTranslations } from "next-intl";
import { AnnotatedText } from "@/components/glossary/annotated-text";

/**
 * Preparación previa de la receta. No es un paso: se muestra antes de los
 * ingredientes y nunca altera la numeración de los pasos.
 */
export function MiseEnPlace({
  tasks,
  compact = false,
}: {
  tasks: string[] | null;
  compact?: boolean;
}) {
  const t = useTranslations("recipe");

  if (!tasks || tasks.length === 0) {
    return null;
  }

  return (
    <section className={compact ? "mt-6" : "mt-10"}>
      <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
        {t("miseEnPlace")}
      </h2>
      <span aria-hidden="true" className="mt-2 block h-px w-10 bg-accent-ink" />
      <ul
        className={
          compact
            ? "mt-3 space-y-1.5 border-l-2 border-accent-ink bg-surface px-3 py-2.5"
            : "mt-3 space-y-2 border-l-2 border-accent-ink bg-surface px-4 py-3"
        }
      >
        {tasks.map((task, index) => (
          <li
            className="flex gap-2 text-sm leading-relaxed text-ink"
            key={`${index}-${task}`}
          >
            <span
              aria-hidden="true"
              className="mt-[0.45em] size-1.5 shrink-0 rotate-45 bg-accent-ink"
            />
            <span>
              <AnnotatedText text={task} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
