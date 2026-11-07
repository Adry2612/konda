import { countPendingRecipes } from "@/lib/pending/queries";
import { CaptureFlow } from "./capture-flow";

export default async function NewRecipePage() {
  const pendingCount = await countPendingRecipes();

  return (
    <div className="mx-auto w-full max-w-[88rem] px-6 py-12">
      <CaptureFlow pendingCount={pendingCount} />
    </div>
  );
}
