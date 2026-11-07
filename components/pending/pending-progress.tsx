import { ExtractionProgress } from "@/components/capture/extraction-progress";
import type {
  ExtractionStage,
  StageProgress,
} from "@/lib/ai/handler";

export function PendingProgress({
  stage,
  progress,
}: {
  stage: ExtractionStage | null;
  progress: StageProgress | null;
}) {
  return (
    <div className="mt-8">
      <ExtractionProgress progress={progress} stage={stage} />
    </div>
  );
}
