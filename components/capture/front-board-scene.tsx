"use client";

import { motion, type Transition } from "framer-motion";
import type { ExtractionStage } from "@/lib/ai/handler";

export type BoardVariant = "tomato" | "onion" | "carrot";

export const VARIANT_BY_STAGE: Record<ExtractionStage, BoardVariant> = {
  captions: "tomato",
  description: "onion",
  transcribing: "carrot",
  video: "carrot",
  structuring: "tomato",
  validating: "onion",
};

const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const KNIFE_CYCLE: Transition = {
  duration: 2.2,
  times: [0, 0.32, 0.56, 1],
  repeat: Infinity,
  ease: "easeInOut",
};

const SLICE_CYCLE: Transition = {
  duration: 2.2,
  times: [0, 0.46, 0.78],
  repeat: Infinity,
  ease: "easeInOut",
};

function Knife({ animated }: { animated: boolean }) {
  const body = (
    <>
      <rect x="-10" y="-30" width="20" height="32" rx="5" {...STROKE} />
      <path d="M-7 -22 h14 M-7 -12 h14" className="text-ink-muted" {...STROKE} />
      <circle cx="0" cy="-23" r="1.8" fill="currentColor" />
      <circle cx="0" cy="-11" r="1.8" fill="currentColor" />
      <path d="M-14 2 H14 V60 Q0 74 -14 60 Z" {...STROKE} />
      <path d="M14 4 V60 Q7 71 0 73" className="text-accent-ink" {...STROKE} />
    </>
  );

  if (!animated) {
    return (
      <g transform="translate(252 52) rotate(-18) translateY(16)">{body}</g>
    );
  }

  return (
    <g transform="translate(252 52) rotate(-18)">
      <motion.g
        animate={{ y: [0, 24, 24, 0], rotate: [-3, 2, 2, -3] }}
        initial={{ y: 0, rotate: -3 }}
        style={{ transformOrigin: "0px 0px" }}
        transition={KNIFE_CYCLE}
      >
        {body}
      </motion.g>
      <motion.path
        animate={{ opacity: [0, 0, 0.65, 0] }}
        d="M18 22 q10 14 4 28"
        initial={{ opacity: 0 }}
        {...STROKE}
        className="text-ink-muted"
        transition={KNIFE_CYCLE}
      />
    </g>
  );
}

function Vegetable({ variant }: { variant: BoardVariant }) {
  if (variant === "onion") {
    return (
      <g data-vegetable="onion">
        <ellipse cx="222" cy="136" rx="32" ry="25" {...STROKE} />
        <ellipse cx="222" cy="136" rx="22" ry="17" {...STROKE} />
        <ellipse cx="222" cy="136" rx="12" ry="9" {...STROKE} />
        <path
          d="M222 111 v-8 M213 113 l-4 -7 M231 113 l4 -7"
          {...STROKE}
        />
        <path
          d="M202 128 Q212 140 202 148"
          className="text-accent-ink"
          {...STROKE}
        />
      </g>
    );
  }

  if (variant === "carrot") {
    return (
      <g data-vegetable="carrot">
        <ellipse cx="214" cy="120" rx="13" ry="8" {...STROKE} />
        <ellipse cx="236" cy="138" rx="12" ry="7" {...STROKE} />
        <ellipse cx="214" cy="152" rx="14" ry="8" {...STROKE} />
        <path
          d="M214 120 h6 M236 138 h6 M214 152 h6"
          className="text-accent-ink"
          {...STROKE}
        />
      </g>
    );
  }

  return (
    <g data-vegetable="tomato">
      <circle cx="222" cy="136" r="31" {...STROKE} />
      <circle cx="222" cy="136" r="20" className="text-accent-ink" {...STROKE} />
      <circle cx="222" cy="136" r="9" {...STROKE} />
      <path
        d="M222 105 v-8 M213 107 l-4 -7 M231 107 l4 -7"
        {...STROKE}
      />
      <path
        d="M202 124 Q212 136 202 148"
        className="text-accent-ink"
        {...STROKE}
      />
    </g>
  );
}

function Slice({
  variant,
  animated,
}: {
  variant: BoardVariant;
  animated: boolean;
}) {
  if (!animated) {
    return null;
  }

  const shape =
    variant === "onion" ? (
      <path d="M-12 9 Q0 22 12 9" {...STROKE} />
    ) : (
      <ellipse cx="0" cy="12" rx="11" ry="6" {...STROKE} />
    );

  return (
    <g transform="translate(192 136)">
      <motion.g
        animate={{ x: [0, 0, -38], opacity: [1, 1, 0] }}
        initial={{ x: 0, opacity: 1 }}
        transition={SLICE_CYCLE}
      >
        {shape}
      </motion.g>
    </g>
  );
}

function ChoppedPile({ variant }: { variant: BoardVariant }) {
  if (variant === "onion") {
    return (
      <g data-pile="onion" className="text-ink-muted">
        <path d="M58 132 Q68 144 78 132" {...STROKE} />
        <path d="M64 144 Q74 156 84 144" {...STROKE} />
        <path d="M52 144 Q62 156 72 144" {...STROKE} />
      </g>
    );
  }

  if (variant === "carrot") {
    return (
      <g data-pile="carrot" className="text-ink-muted">
        <ellipse cx="64" cy="134" rx="7" ry="5" {...STROKE} />
        <ellipse cx="80" cy="144" rx="6" ry="4" {...STROKE} />
        <ellipse cx="68" cy="152" rx="8" ry="5" {...STROKE} />
        <circle
          cx="64"
          cy="134"
          r="2"
          fill="currentColor"
          className="text-accent-ink"
        />
      </g>
    );
  }

  return (
    <g data-pile="tomato" className="text-ink-muted">
      <circle cx="64" cy="132" r="7" {...STROKE} />
      <circle cx="80" cy="142" r="5" {...STROKE} />
      <circle cx="66" cy="151" r="8" {...STROKE} />
      <circle
        cx="64"
        cy="132"
        r="2"
        fill="currentColor"
        className="text-accent-ink"
      />
    </g>
  );
}

/**
 * Tabla de cortar vista de frente, con cuchillo y un ingrediente por etapa.
 * La escena es decorativa: el progreso real vive en el texto y la barra.
 */
export function FrontBoardScene({
  variant,
  animated,
}: {
  variant: BoardVariant;
  animated: boolean;
}) {
  return (
    <g data-scene="front-board" data-variant={variant}>
      <rect
        {...STROKE}
        fill="var(--color-raised)"
        height="142"
        rx="18"
        width="320"
        x="20"
        y="58"
      />
      <path d="M20 186 H340" className="text-ink-muted" {...STROKE} />
      <circle cx="46" cy="150" r="8" {...STROKE} />

      <g className="text-ink-muted" opacity="0.35">
        <path d="M36 92 C 120 86, 240 98, 324 90" {...STROKE} />
        <path d="M36 124 C 120 118, 240 130, 324 122" {...STROKE} />
        <path d="M36 160 C 120 154, 240 166, 324 158" {...STROKE} />
      </g>

      <ChoppedPile variant={variant} />
      <Vegetable variant={variant} />
      <Slice animated={animated} variant={variant} />
      <Knife animated={animated} />
    </g>
  );
}
