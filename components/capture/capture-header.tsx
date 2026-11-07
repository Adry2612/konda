export function CaptureHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <header>
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
        {eyebrow}
      </p>
      <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
        {title}
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted">
        {subtitle}
      </p>
    </header>
  );
}
