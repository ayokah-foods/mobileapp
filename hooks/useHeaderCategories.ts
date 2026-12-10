"use client";

import { useQuery } from "@tanstack/react-query";
import { resolveCategoryIcon } from "@/lib/categoryIcon";
import type { HeaderCategory } from "@/components/common/Header";
import { fetchRootCategories } from "@/services/categories";

const CATEGORY_STALE_TIME_MS = 20 * 60 * 60 * 1000;

export function useHeaderCategories() {
  const query = useQuery({
    queryKey: ["categories", { type: "product", with_items: true }],
    queryFn: ({ signal }) =>
      fetchRootCategories(signal, "product", true),
    staleTime: CATEGORY_STALE_TIME_MS,
  });

  const headerCategories: HeaderCategory[] = (query.data ?? []).map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    icon: resolveCategoryIcon(cat, 17),
  }));

  return {
    ...query,
    headerCategories,
  };
}
