"use client";

import Link from "next/link";
import Image from "next/image";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, PackageSearch } from "lucide-react";
import { ListingCard } from "./ListingCard";
import { Button } from "@/components/common/Button";
import { SearchInput } from "@/components/common/SearchInput";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import {
  fetchCategoryListingsBySlug,
  fetchPublicListings,
  type CategoryListingsPage,
} from "@/services/listings";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

type ListingTypeFilter = "all" | "product" | "service";

const listingTypeOptions = [
  { value: "all", label: "All listings" },
  { value: "product", label: "Products" },
  { value: "service", label: "Services" },
];

interface CategoryProductsProps {
  categoryName: string;
  categoryDescription?: string | null;
  categorySlug?: string;
  parentImageUrl?: string | null;
  countryCode?: string | null;
  initialPage: CategoryListingsPage;
  initialListingType?: ListingTypeFilter;
  initialSearch?: string;
}

export function CategoryProducts({
  categoryName,
  categoryDescription,
  categorySlug,
  parentImageUrl,
  countryCode,
  initialPage,
  initialListingType = "all",
  initialSearch = "",
}: CategoryProductsProps) {
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [listingType, setListingType] = useState<ListingTypeFilter>(initialListingType);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setDebouncedSearch(searchTerm.trim()),
      SEARCH_DEBOUNCE_MS,
    );

    return () => window.clearTimeout(timeoutId);
  }, [searchTerm]);

  const {
    data,
    error,
    isPending,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: [
      categorySlug ? "category-listings" : "public-listings",
      categorySlug ?? "all",
      countryCode,
      debouncedSearch,
      listingType,
    ],
    queryFn: ({ pageParam, signal }) => {
      const params = {
        limit: PAGE_SIZE,
        offset: pageParam,
        search: debouncedSearch || undefined,
        listingType: listingType === "all" ? undefined : listingType,
      };
      return categorySlug
        ? fetchCategoryListingsBySlug(
            categorySlug,
            params,
            signal,
            { countryCode },
          )
        : fetchPublicListings(params, signal, { countryCode });
    },
    initialPageParam: 0,
    initialData:
      debouncedSearch === initialSearch && listingType === initialListingType
        ? { pages: [initialPage], pageParams: [0] }
        : undefined,
    getNextPageParam: (lastPage) => {
      const nextOffset = lastPage.offset + lastPage.items.length;
      return nextOffset < lastPage.total ? nextOffset : undefined;
    },
    staleTime: 60_000,
  });

  const pages = data?.pages ?? [];
  const listings = pages.flatMap((page) => page.items);
  const total = pages[0]?.total ?? 0;
  const hasActiveFilters = Boolean(searchTerm.trim()) || listingType !== "all";
  const hasUnconvertedPrices = listings.some(
    (listing) =>
      !listing.conversion_applied &&
      listing.currency !== listing.display_currency,
  );

  const handleListingTypeChange = (value: string) => {
    if (value === "all" || value === "product" || value === "service") {
      setListingType(value);
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setDebouncedSearch("");
    setListingType("all");
  };

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void fetchNextPage();
        }
      },
      { rootMargin: "0px 0px 240px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  return (
    <section aria-labelledby="category-products-heading">
      {parentImageUrl ? (
        <div className="ayokah-category-hero mb-6">
          <Image
            src={parentImageUrl}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1200px"
            unoptimized
            className="ayokah-category-hero__image"
          />
          <div className="ayokah-category-hero__overlay" />
          <div className="ayokah-category-hero__content">
            <p className="ayokah-category-hero__eyebrow">
              Explore the collection
            </p>
            <h2
              id="category-products-heading"
              className="ayokah-category-hero__title"
            >
              {categoryName}
            </h2>
            {categoryDescription?.trim() && (
              <p className="ayokah-category-hero__description">
                {categoryDescription}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2
            id="category-products-heading"
            className="font-heading text-xl font-bold text-foreground sm:text-2xl"
          >
            Available listings
          </h2>
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_16rem] md:items-end">
        <SearchInput
          value={searchTerm}
          onChange={setSearchTerm}
          onClear={() => {
            setSearchTerm("");
            setDebouncedSearch("");
          }}
          placeholder={`Search ${categoryName.toLowerCase()} listings`}
          maxLength={100}
          aria-label={`Search ${categoryName} listings`}
        />
        <SelectDropdown
          label="Listing type"
          options={listingTypeOptions}
          value={listingType}
          onChange={(event) => handleListingTypeChange(event.target.value)}
        />
      </div>

      {!isPending && !error && (
        <div className="sr-only" aria-live="polite">
          {total} listings found
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-2xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm text-foreground"
        >
          Listings may be out of date. Check your connection and try again.
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
            className="ml-3"
          >
            Try again
          </Button>
        </div>
      )}

      {hasUnconvertedPrices && (
        <p
          role="status"
          className="mb-5 rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-muted"
        >
          Some prices are shown in the seller&apos;s original currency because
          an exchange rate is unavailable.
        </p>
      )}

      {listings.length > 0 && !isPending && (
        <p className="mb-3 text-xs font-medium text-muted">
          Showing {listings.length} of {total} listings
        </p>
      )}

      {isPending && (
        <div
          role="status"
          aria-label="Loading listings"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5"
        >
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-2xl border border-border bg-background"
            >
              <div className="aspect-square animate-pulse bg-surface" />
              <div className="space-y-2 p-3 sm:p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-surface" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-surface" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isPending && !error && listings.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {listings.map((listing, index) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              loading={index === 0 ? "eager" : "lazy"}
            />
          ))}
        </div>
      )}

      {!isPending && !error && listings.length === 0 && (
        <div className="rounded-3xl border border-border bg-surface px-6 py-14 text-center">
          <PackageSearch
            size={30}
            className="mx-auto text-muted"
            aria-hidden="true"
          />
          <h3 className="mt-3 text-lg font-semibold text-foreground">
            {hasActiveFilters
              ? "No listings match these filters"
              : "Nothing here just yet"}
          </h3>
          <p className="mt-1 text-sm text-muted">
            {hasActiveFilters
              ? "Try another search or listing type."
              : categorySlug
                ? "New listings in this category will appear here."
                : "New listings will appear here."}
          </p>
          {hasActiveFilters && (
            <Button type="button" onClick={clearFilters} className="mt-4">
              Clear filters
            </Button>
          )}
          {categorySlug && (
            <Link
              href="/items"
              className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-background px-5 font-medium text-foreground transition-colors hover:border-primary/30 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              View all products
            </Link>
          )}
        </div>
      )}

      {hasNextPage ? (
        <div
          ref={loadMoreRef}
          role="status"
          aria-live="polite"
          className="mt-8 flex flex-col items-center gap-3 border-t border-border pt-6"
        >
          <p className="flex items-center gap-2 text-sm font-medium text-muted">
            <ArrowDown size={16} aria-hidden="true" />
            Keep scrolling to see more
          </p>
          <Button
            type="button"
            variant="outline"
            loading={isFetchingNextPage}
            onClick={() => void fetchNextPage()}
          >
            Load more
          </Button>
        </div>
      ) : (
        listings.length > 0 && (
          <div
            role="status"
            className="mt-8 rounded-2xl border border-border bg-surface px-5 py-6 text-center"
          >
            <p className="font-semibold text-foreground">You&apos;re all caught up</p>
            <p className="mt-1 text-sm text-muted">
              That&apos;s everything in {categoryName} for now.
            </p>
          </div>
        )
      )}
    </section>
  );
}
