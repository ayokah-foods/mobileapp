"use client";

import { useQueries } from "@tanstack/react-query";
import { ListingCollection } from "@/components/item/ListingCollection";
import {
  fetchBoughtTogetherListings,
  type CategoryListingsRequestContext,
} from "@/services/listings";

interface FrequentlyBoughtTogetherListingsProps {
  listingIds: number[];
  countryCode?: string | null;
}

export function FrequentlyBoughtTogetherListings({
  listingIds,
  countryCode,
}: FrequentlyBoughtTogetherListingsProps) {
  const uniqueListingIds = [...new Set(listingIds)];
  const requestContext: CategoryListingsRequestContext = { countryCode };
  const queries = useQueries({
    queries: uniqueListingIds.map((listingId) => ({
      queryKey: ["cart-bought-together", listingId, countryCode],
      queryFn: ({ signal }) =>
        fetchBoughtTogetherListings(listingId, 6, signal, requestContext),
      staleTime: 60_000,
    })),
  });

  if (uniqueListingIds.length === 0) return null;

  const excludedIds = new Set(uniqueListingIds);
  const seenIds = new Set<number>();
  const items = queries
    .flatMap((query) => query.data?.items ?? [])
    .filter((listing) => {
      if (excludedIds.has(listing.id) || seenIds.has(listing.id)) return false;
      seenIds.add(listing.id);
      return true;
    });
  const isLoading = queries.some((query) => query.isPending);
  const hasError = queries.some((query) => query.isError);

  return (
    <>
      <ListingCollection
        title="Frequently bought together"
        items={items}
        layout="horizontal"
        isLoading={isLoading}
        errorMessage={
          hasError && items.length === 0
            ? "Frequently bought together listings could not be loaded."
            : undefined
        }
        emptyMessage="No related listings are available yet."
      />
      {hasError && items.length > 0 && (
        <p role="status" className="mt-2 text-sm text-muted">
          Some related listings could not be loaded.
        </p>
      )}
    </>
  );
}
