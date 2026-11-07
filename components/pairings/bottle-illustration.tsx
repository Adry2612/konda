import type { StyleKind, WineColor } from "@/lib/pairings/schema";

type IllustrationVariant =
  | "red"
  | "white"
  | "rose"
  | "sparkling"
  | "beer"
  | "cider"
  | "cocktail"
  | "alcohol_free";

function variantFor(
  kind: StyleKind,
  wineColor: WineColor | null,
): IllustrationVariant {
  if (kind === "beer") return "beer";
  if (kind === "cider") return "cider";
  if (kind === "cocktail") return "cocktail";
  if (kind === "alcohol_free") return "alcohol_free";

  switch (wineColor) {
    case "red":
      return "red";
    case "white":
      return "white";
    case "rose":
      return "rose";
    case "sparkling":
      return "sparkling";
    default:
      return "red";
  }
}

/**
 * Respaldo propio para una botella sin foto. Nunca deja un hueco roto.
 */
export function BottleIllustration({
  kind,
  wineColor,
  className,
}: {
  kind: StyleKind;
  wineColor: WineColor | null;
  className?: string;
}) {
  const variant = variantFor(kind, wineColor);

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 64 160"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M25 7h14v41c0 7 11 13 11 26v69a9 9 0 0 1-9 9H23a9 9 0 0 1-9-9V74c0-13 11-19 11-26V7Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path d="M25 7h14v12H25z" fill="currentColor" opacity="0.18" />
      <path
        d="M18 84h28v51a7 7 0 0 1-7 7H25a7 7 0 0 1-7-7V84Z"
        fill="currentColor"
        opacity="0.08"
      />
      {variant === "red" ? (
        <>
          <path d="M20 96h24v12H20z" fill="currentColor" opacity="0.6" />
          <path d="M24 116h16v6H24z" fill="currentColor" opacity="0.35" />
        </>
      ) : null}
      {variant === "white" ? (
        <>
          <path d="M20 96h24v18H20z" fill="currentColor" opacity="0.35" />
          <path d="M24 120h16v4H24z" fill="currentColor" opacity="0.2" />
        </>
      ) : null}
      {variant === "rose" ? (
        <>
          <path d="M20 96h24v14H20z" fill="currentColor" opacity="0.45" />
          <circle cx="32" cy="124" fill="currentColor" opacity="0.3" r="3" />
        </>
      ) : null}
      {variant === "sparkling" ? (
        <>
          <path d="M20 96h24v10H20z" fill="currentColor" opacity="0.5" />
          <circle cx="26" cy="118" fill="currentColor" opacity="0.5" r="1.6" />
          <circle cx="36" cy="124" fill="currentColor" opacity="0.5" r="1.6" />
          <circle cx="31" cy="132" fill="currentColor" opacity="0.5" r="1.6" />
        </>
      ) : null}
      {variant === "beer" ? (
        <>
          <path d="M21 94h22v20H21z" fill="currentColor" opacity="0.35" />
          <path d="M24 120h16v6H24z" fill="currentColor" opacity="0.2" />
        </>
      ) : null}
      {variant === "cider" ? (
        <>
          <path d="M21 96h22v14H21z" fill="currentColor" opacity="0.3" />
          <path d="M25 118h14v5H25z" fill="currentColor" opacity="0.2" />
        </>
      ) : null}
      {variant === "cocktail" ? (
        <>
          <path d="M20 96h24v12H20z" fill="currentColor" opacity="0.4" />
          <path d="M32 112v14" stroke="currentColor" strokeWidth="1.4" />
          <path d="M26 128h12" stroke="currentColor" strokeWidth="1.4" />
        </>
      ) : null}
      {variant === "alcohol_free" ? (
        <>
          <path d="M20 96h24v10H20z" fill="currentColor" opacity="0.25" />
          <path
            d="M24 118h16M24 124h16"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </>
      ) : null}
    </svg>
  );
}
