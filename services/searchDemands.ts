import { apiClient } from "@/lib/api";

export interface AdminSearchDemand {
  id: number;
  query: string;
  seller_shop_id: number | null;
  seller_shop_name: string | null;
  created_at: string;
}

export interface AdminSearchDemandPage {
  total: number;
  items: AdminSearchDemand[];
}

export async function recordSearchDemand(
  query: string,
  listingId: number | null,
): Promise<void> {
  await apiClient.post("/search-demands", {
    query,
    listing_id: listingId,
  });
}

export async function fetchAdminSearchDemands(
  unmatchedOnly: boolean,
): Promise<AdminSearchDemandPage> {
  const { data } = await apiClient.get<AdminSearchDemandPage>(
    "/admin/search-demands",
    {
      params: { unmatched_only: unmatchedOnly, limit: 50 },
    },
  );
  return data;
}
