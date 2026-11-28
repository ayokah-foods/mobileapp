import { apiClient } from "@/lib/api";

export type SellerReviewStatus = "all" | "pending" | "replied";

export interface SellerReviewCustomer {
  id: number;
  first_name: string;
  last_name: string | null;
  name: string;
  profile_photo: string | null;
}

export interface SellerReviewListing {
  id: number;
  title: string;
  slug: string;
  image_url: string | null;
}

export interface SellerReviewItem {
  id: number;
  rating: number;
  comment: string | null;
  images: string[];
  reply: string | null;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
  customer: SellerReviewCustomer;
  listing: SellerReviewListing;
  order_id: number | null;
}

export interface SellerReviewStats {
  average_rating: number;
  total_reviews: number;
  pending_reviews: number;
  replied_reviews: number;
  rating_breakdown: Record<string, number>;
}

export interface SellerReviewReport {
  items: SellerReviewItem[];
  total: number;
  limit: number;
  offset: number;
  stats: SellerReviewStats;
}

export async function fetchSellerReviews(
  {
    status = "all",
    rating,
    limit = 10,
    offset = 0,
  }: {
    status?: SellerReviewStatus;
    rating?: number;
    limit?: number;
    offset?: number;
  } = {},
  signal?: AbortSignal,
): Promise<SellerReviewReport> {
  const { data } = await apiClient.get<SellerReviewReport>("/shops/me/reviews", {
    params: { status, rating, limit, offset },
    signal,
  });
  return data;
}

export async function replyToSellerReview(
  reviewId: number,
  reply: string,
): Promise<SellerReviewItem> {
  const { data } = await apiClient.post<SellerReviewItem>(
    `/shops/me/reviews/${reviewId}/reply`,
    { reply },
  );
  return data;
}

export async function deleteSellerReviewReply(
  reviewId: number,
): Promise<SellerReviewItem> {
  const { data } = await apiClient.delete<SellerReviewItem>(
    `/shops/me/reviews/${reviewId}/reply`,
  );
  return data;
}
