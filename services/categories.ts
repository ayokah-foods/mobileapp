import axios from "axios";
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
  children?: ApiCategory[] | null;
}

export function findCategoryParent(
  categories: ApiCategory[],
  categoryId: number | string,
  parent: ApiCategory | null = null,
): ApiCategory | null {
  for (const category of categories) {
    if (String(category.id) === String(categoryId)) {
      return parent;
    }

    const foundParent = findCategoryParent(
      category.children ?? [],
      categoryId,
      category,
    );
    if (foundParent) return foundParent;
  }

  return null;
}

export interface FetchCategoriesParams {
  type?: "product" | "service";
  only_active?: boolean;
}

export interface RootCategory {
  id: number;
  name: string;
  slug: string;
  type: "product" | "service";
  description: string | null;
  icon_url: string | null;
  banner_url: string | null;
}

export interface CategoryChild {
  id: number;
  name: string;
  slug: string;
  type: "product" | "service";
  parent_id: number;
}

export async function fetchRootCategories(
  signal?: AbortSignal,
  type?: RootCategory["type"],
  withItems = false,
): Promise<RootCategory[]> {
  const { data } = await apiClient.get<RootCategory[]>("/categories/root-flat", {
    params: {
      only_active: true,
      with_items: withItems,
      ...(type ? { type } : {}),
    },
    signal,
  });

  return data;
}

export async function fetchCategoryBySlug(
  slug: string,
  signal?: AbortSignal,
): Promise<ApiCategory | null> {
  try {
    const { data } = await apiClient.get<ApiCategory>(
      `/categories/${encodeURIComponent(slug)}`,
      { signal },
    );

    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null;
    }

    throw error;
  }
}

export async function fetchCategoryChildrenBySlug(
  slug: string,
  signal?: AbortSignal,
): Promise<CategoryChild[]> {
  const { data } = await apiClient.get<CategoryChild[]>(
    `/categories/${encodeURIComponent(slug)}/children`,
    {
      params: { only_active: true },
      signal,
    },
  );

  return data;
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

export async function fetchRandomStorefrontRootCategories(
  type?: FetchCategoriesParams["type"],
  signal?: AbortSignal,
): Promise<RootCategory[]> {
  const { data } = await apiClient.get<RootCategory[]>(
    "/categories/storefront/random",
    {
      params: type ? { type } : undefined,
      signal,
    },
  );

  return data;
}
