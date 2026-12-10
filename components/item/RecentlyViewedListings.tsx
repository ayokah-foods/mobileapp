"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import { ListingCollection } from "@/components/item/ListingCollection";
import {
  fetchCategoryListingsBySlug,
  fetchRecentlyViewedListings,
  type CategoryListingsRequestContext,
} from "@/services/listings";

const RECENTLY_VIEWED_STORAGE_KEY = "ayokah:recently-viewed:v1";

function readRecentListingIds(value: string | null): number[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (id): id is number => Number.isSafeInteger(id) && id > 0,
    );
  } catch (error) {
    console.error("Could not read recently viewed listing IDs.", error);
    return [];
  }
}

interface RecentlyViewedListingsProps {
  currentListingId?: number;
  countryCode?: string | null;
  excludeListingIds?: number[];
  categorySlugs?: (string | null | undefined)[];
}

export function RecentlyViewedListings({
  currentListingId,
  countryCode,
  excludeListingIds = [],
  categorySlugs = [],
}: RecentlyViewedListingsProps) {
  const recentHistoryQuery = useQuery({
    queryKey: [
      "recently-viewed-listing-ids",
      currentListingId ?? "cart",
    ],
    queryFn: () => {
      let previousIds: number[] = [];
      try {
        previousIds = readRecentListingIds(
          window.localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY),
        ).filter((id) => id !== currentListingId);
      } catch (error) {
        console.error("Could not access recently viewed listing IDs.", error);
      }

      if (currentListingId !== undefined) {
        try {
          window.localStorage.setItem(
            RECENTLY_VIEWED_STORAGE_KEY,
            JSON.stringify([currentListingId, ...previousIds].slice(0, 20)),
          );
        } catch (error) {
          console.error("Could not save recently viewed listing IDs.", error);
        }
      }

      return previousIds.slice(0, 20);
    },
    staleTime: currentListingId === undefined ? 0 : Infinity,
  });
  const recentListingIds = recentHistoryQuery.data ?? [];
  const requestContext: CategoryListingsRequestContext = { countryCode };

  const recentListingsQuery = useQuery({
    queryKey: ["recently-viewed-listings", recentListingIds, countryCode],
    queryFn: ({ signal }) =>
      fetchRecentlyViewedListings(recentListingIds, signal, requestContext),
    enabled: recentHistoryQuery.isSuccess && recentListingIds.length > 0,
    staleTime: 60_000,
  });
  const uniqueCategorySlugs = [
    ...new Set(categorySlugs.filter((slug): slug is string => Boolean(slug))),
  ];
  const categoryListingsQueries = useQueries({
    queries: uniqueCategorySlugs.map((categorySlug) => ({
      queryKey: ["cart-category-listings", categorySlug, countryCode],
      queryFn: ({ signal }) =>
        fetchCategoryListingsBySlug(
          categorySlug,
          { limit: 20 },
          signal,
          requestContext,
        ),
      staleTime: 60_000,
    })),
  });
  const excludedIds = new Set(excludeListingIds);
  const recentlyViewed = (recentListingsQuery.data?.items ?? []).filter(
    (listing) => !excludedIds.has(listing.id),
  );
  const categoryListings = categoryListingsQueries.flatMap(
    (query) => query.data?.items ?? [],
  );
  const seenListingIds = new Set(recentlyViewed.map((listing) => listing.id));
  const combinedListings = [
    ...recentlyViewed,
    ...categoryListings.filter(
      (listing) =>
        !excludedIds.has(listing.id) && !seenListingIds.has(listing.id),
    ),
  ];

  if (combinedListings.length === 0) return null;

  return (
    <ListingCollection
      title="Recently viewed"
      items={combinedListings}
      layout="horizontal"
    />
  );
}
