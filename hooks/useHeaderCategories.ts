"use client";

import { useQuery } from "@tanstack/react-query";
import { resolveCategoryIcon } from "@/lib/categoryIcon";
import type { HeaderCategory } from "@/components/common/Header";
import { fetchCategories } from "@/services/categories";

export function useHeaderCategories() {
  const query = useQuery({
    queryKey: ["categories", { type: "product", only_active: false }],
    queryFn: ({ signal }) =>
      fetchCategories({ type: "product", only_active: false }, signal),
    staleTime: 1000 * 60 * 5, // 5 minutes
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
