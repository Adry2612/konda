"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

const EASE = [0.16, 1, 0.3, 1] as const;

export type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Posición dentro de una lista; añade 80 ms de retardo por índice. */
  index?: number;
  /** Retardo adicional en milisegundos. */
  delay?: number;
};

export function Reveal({
  children,
  className,
  index = 0,
  delay = 0,
}: RevealProps) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return (
      <div className={className} data-reveal="static">
        {children}
      </div>
    );
  }

  return (
    <motion.div
      className={className}
      data-reveal="animated"
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{
        duration: 0.6,
        ease: EASE,
        delay: delay + index * 80,
      }}
    >
      {children}
    </motion.div>
  );
}
