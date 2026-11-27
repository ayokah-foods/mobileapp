import { apiClient } from "@/lib/api";
import type { CategoryIconInput } from "@/lib/categoryIcon";

export interface ApiCategory extends CategoryIconInput {
  id: number | string;
  parent_id?: number | string | null;
  name: string;
  slug: string;
  description?: string | null;
  type?: "PRODUCT" | "SERVICE" | string | null;
  is_active?: boolean;
  is_featured?: boolean;
  display_order?: number;
  icon_url?: string | null;
  icon_public_id?: string | null;
  banner_url?: string | null;
  banner_public_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface FetchCategoriesParams {
  type?: "product" | "service";
  only_active?: boolean;
}

export async function fetchCategories(
  params: FetchCategoriesParams = { type: "product", only_active: false },
  signal?: AbortSignal
): Promise<ApiCategory[]> {
  const { data } = await apiClient.get<ApiCategory[]>("/categories", {
    params: {
      type: params.type ?? "product",
      only_active: params.only_active ?? false,
    },
    signal,
  });

  return Array.isArray(data) ? data : [];
}
