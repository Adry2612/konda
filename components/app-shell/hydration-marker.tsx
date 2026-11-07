"use client";

import { useEffect } from "react";

/**
 * Marca el documento cuando React ha hidratado la interfaz. Permite que las
 * pruebas esperen a que los controles respondan antes de interactuar y deja
 * una señal estable para animaciones que no deben ejecutarse en el HTML
 * servido.
 */
export function HydrationMarker() {
  useEffect(() => {
    document.documentElement.dataset.hydrated = "true";
  }, []);

  return null;
}
