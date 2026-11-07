export function ServiceProgress({
  current,
  total,
}: {
  current: number;
  total: number;
}) {
  return (
    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
      {current} / {total}
    </p>
  );
}
