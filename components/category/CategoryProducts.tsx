"use client";

import Image from "next/image";
import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, PackageSearch, Play, Star } from "lucide-react";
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
  categorySlug?: string;
  countryCode?: string | null;
  initialPage: CategoryListingsPage;
}

function formatCurrency(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(amount);
  } catch (error) {
    if (error instanceof RangeError) {
      return `${currency} ${amount.toFixed(2)}`;
    }
    throw error;
  }
}

export function CategoryProducts({
  categoryName,
  categorySlug,
  countryCode,
  initialPage,
}: CategoryProductsProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [listingType, setListingType] = useState<ListingTypeFilter>("all");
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
      !debouncedSearch && listingType === "all"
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
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="category-products-heading"
            className="font-heading text-2xl font-bold text-foreground"
          >
            Available listings
          </h2>
        </div>
      </div>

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
          {listings.map((listing) => {
            const image =
              listing.images.find((item) => item.is_primary)?.url ??
              listing.images[0]?.url;
            const price =
              listing.display_sales_price ?? listing.display_regular_price;
            const discountPercent =
              listing.display_sales_price !== null &&
              listing.display_regular_price > 0
                ? Math.round(
                    ((listing.display_regular_price -
                      listing.display_sales_price) /
                      listing.display_regular_price) *
                      100,
                  )
                : 0;

            return (
              <article
                key={listing.id}
                className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm"
              >
                <div className="relative aspect-4/5 overflow-hidden bg-surface">
                  <Link
                    href={`/item/${encodeURIComponent(listing.slug)}`}
                    aria-label={`View ${listing.title}`}
                    className="group absolute inset-0"
                  >
                    {image ? (
                      <Image
                        src={image}
                        alt={listing.title}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        unoptimized
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-muted">
                        <PackageSearch size={34} aria-hidden="true" />
                      </div>
                    )}
                    {listing.type === "service" && (
                      <span className="absolute left-2 top-2 rounded-full border border-border bg-background/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-foreground">
                        Service
                      </span>
                    )}
                    <div className="absolute right-2 top-2 flex flex-col items-end gap-1.5">
                     
                      {discountPercent > 0 && (
                        <span className="rounded-full bg-tertiary px-2 py-1 text-[11px] font-bold text-tertiary-foreground shadow-sm sm:px-2.5 sm:py-1.5 sm:text-xs">
                          {discountPercent}% off
                        </span>
                      )}
                    </div>
                    <span className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 translate-y-2 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 group-active:translate-y-0 group-active:opacity-100">
                      View now
                    </span>
                  </Link>
                  {listing.video_url && (
                    <a
                      href={listing.video_url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Watch video for ${listing.title}`}
                      title="Watch listing video"
                      className="absolute bottom-2 right-2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background/90 text-primary shadow-sm transition-colors hover:bg-background"
                    >
                      <Play size={17} fill="currentColor" aria-hidden="true" />
                    </a>
                  )}
                </div>
                <div className="px-3 py-2.5 sm:px-4 sm:py-3">
                  <Link
                    href={`/item/${encodeURIComponent(listing.slug)}`}
                    className="block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <h3 className="line-clamp-1 min-h-5 text-sm font-semibold text-foreground sm:line-clamp-2 sm:min-h-10">
                      {listing.title}
                    </h3>
                    <p className="mt-1.5 font-bold text-primary">
                      {formatCurrency(price, listing.display_currency)}
                    </p>
                    {listing.display_sales_price !== null && (
                      <p className="text-xs text-muted line-through">
                        {formatCurrency(
                          listing.display_regular_price,
                          listing.display_currency,
                        )}
                      </p>
                    )}
                  </Link>
                </div>
              </article>
            );
          })}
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
