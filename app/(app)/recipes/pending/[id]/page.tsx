import { notFound } from "next/navigation";
import { getPendingRecipe } from "@/lib/pending/queries";
import { PendingReview } from "./pending-review";

export default async function PendingReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const pending = await getPendingRecipe(id);

  if (!pending) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-[88rem] px-6 py-12">
      <PendingReview pending={pending} />
    </div>
  );
}
