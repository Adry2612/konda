import type { ReactNode } from "react";

/**
 * Composición editorial de la captura: introducción a la izquierda y comanda
 * a la derecha. En móvil se apila en una sola columna.
 */
export function CaptureStage({
  intro,
  ticket,
}: {
  intro: ReactNode;
  ticket: ReactNode;
}) {
  return (
    <div className="mt-8 grid min-w-0 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
      <div className="min-w-0 lg:col-span-5">{intro}</div>
      <div className="min-w-0 lg:col-span-7">{ticket}</div>
    </div>
  );
}
