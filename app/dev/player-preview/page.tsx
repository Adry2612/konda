import { SocialVideoPlayer } from "@/components/recipe/social-video-player";

const SOURCE =
  "https://www.tiktok.com/@geoffreyzakarian/video/7463489217960643882";
const SRC = `/api/media/stream?url=${encodeURIComponent(SOURCE)}`;

const VARIANTS = [
  {
    theme: "actual",
    label: "Actual",
    description:
      "Controles superpuestos oscuros y acento carmesí. Mantiene el tema base.",
  },
  {
    theme: "tinta",
    label: "Tinta",
    description:
      "Controles superpuestos oscuros, borde neutro y acento carmesí. El vídeo manda.",
  },
  {
    theme: "carmesi",
    label: "Carmesí · blanco",
    description:
      "Borde carmesí, controles superpuestos oscuros y progreso carmesí. Más dominante.",
  },
  {
    theme: "carmesi-negro",
    label: "Carmesí · negro",
    description:
      "Borde carmesí, controles superpuestos oscuros y progreso carmesí. Es el reproductor por defecto.",
  },
] as const;

export default function PlayerPreviewPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-12">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
          Desarrollo
        </p>
        <h1 className="mt-3 font-display text-4xl leading-[1.05] tracking-[-0.03em] text-ink">
          Vista previa del reproductor
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
          El mismo componente con cuatro variantes. Esta ruta es temporal y no
          está enlazada desde la navegación.
        </p>
      </header>

      <div className="mt-10 grid gap-10 md:grid-cols-2 xl:grid-cols-3">
        {VARIANTS.map((variant) => (
          <section key={variant.theme}>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              {variant.label}
            </p>
            <div className="mt-3">
              <SocialVideoPlayer
                externalLabel="Abrir el vídeo original"
                externalUrl={SOURCE}
                platform="tiktok"
                portrait
                src={SRC}
                theme={variant.theme}
                title={`Reproductor ${variant.label}`}
              />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              {variant.description}
            </p>
          </section>
        ))}
      </div>
    </main>
  );
}
