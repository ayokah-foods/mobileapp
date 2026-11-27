import { apiClient } from "@/lib/api";

export interface SellerDashboardStats {
  products_count: number;
  sales_count: number;
  revenue_gbp: number;
  orders_count: number;
  pending_reviews_count: number | null;
  reviews_count: number;
}

export async function fetchSellerDashboardStats(
  signal?: AbortSignal,
): Promise<SellerDashboardStats> {
  const { data } = await apiClient.get<SellerDashboardStats>(
    "/shops/me/dashboard-stats",
    { signal },
  );
  return data;
}
