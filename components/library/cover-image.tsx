"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Portada con el propio fotograma difuminado de fondo y la imagen nítida
 * encima. Prueba las fuentes en orden y desaparece si todas fallan.
 */
export function CoverImage({
  sources,
  alt,
  className,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  priority = false,
}: {
  sources: string[];
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const [index, setIndex] = useState(0);

  if (sources.length === 0 || index >= sources.length) {
    return null;
  }

  const src = sources[index];

  return (
    <div
      className={cn(
        "relative aspect-video w-full overflow-hidden bg-raised",
        className,
      )}
    >
      <Image
        alt=""
        aria-hidden="true"
        className="scale-110 object-cover opacity-60 blur-xl"
        fill
        priority={priority}
        sizes={sizes}
        src={src}
      />
      <Image
        alt={alt}
        className="object-contain"
        fill
        onError={() => setIndex((current) => current + 1)}
        priority={priority}
        sizes={sizes}
        src={src}
      />
    </div>
  );
}
