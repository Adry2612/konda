import type { CaptureDraft } from "@/types/capture";
import { CoverImage } from "@/components/library/cover-image";
import { RecipeVideo } from "@/components/recipe/recipe-screen";
import { videoSourceFromUrl } from "@/lib/recipes/video-source";

export function CaptureReviewMedia({
  draft,
  externalLabel,
  videoTitle,
  coverAlt,
}: {
  draft: CaptureDraft;
  externalLabel: string;
  videoTitle: string;
  coverAlt: string;
}) {
  if (draft.sourceUrl) {
    return (
      <RecipeVideo
        externalLabel={externalLabel}
        externalUrl={draft.sourceUrl}
        poster={draft.sourceThumbnailUrl}
        source={videoSourceFromUrl(draft.sourceUrl)}
        title={videoTitle}
      />
    );
  }

  if (draft.sourceThumbnailUrl) {
    return (
      <div className="overflow-hidden rounded-card border border-line">
        <CoverImage
          alt={coverAlt}
          sources={[draft.sourceThumbnailUrl]}
        />
      </div>
    );
  }

  return null;
}
