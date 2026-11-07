import { CoverImage } from "@/components/library/cover-image";

export function PendingCover({
  coverUrl,
  coverAlt,
}: {
  coverUrl: string | null;
  coverAlt: string;
}) {
  if (!coverUrl) {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-card border border-line">
      <CoverImage alt={coverAlt} sources={[coverUrl]} />
    </div>
  );
}
