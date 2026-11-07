import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const tones = {
  neutral: "border border-line bg-raised text-ink-muted",
  accent: "bg-accent text-on-accent",
  red: "bg-tag-red-surface text-tag-red",
  blue: "bg-tag-blue-surface text-tag-blue",
  green: "bg-tag-green-surface text-tag-green",
  amber: "bg-tag-amber-surface text-tag-amber",
} as const;

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: keyof typeof tones;
};

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center rounded-full px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] break-words",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
