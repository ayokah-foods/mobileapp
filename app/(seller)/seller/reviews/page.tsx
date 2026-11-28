import SellerReviewsPage from "@/components/seller/SellerReviewsPage";
import type { SellerReviewStatus } from "@/services/sellerReviews";

export const instant = false;

export default async function SellerReviewsRoute({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status: SellerReviewStatus =
    params.status === "pending" || params.status === "replied"
      ? params.status
      : "all";

  return <SellerReviewsPage initialStatus={status} />;
}
