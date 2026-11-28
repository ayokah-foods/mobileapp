"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MapPin } from "lucide-react";
import {
  type KeyboardEvent,
  useRef,
  useState,
} from "react";
import { ListingCollection } from "@/components/item/ListingCollection";
import {
  fetchBoughtTogetherListings,
  fetchCategoryListingsBySlug,
  fetchListingRecommendations,
  fetchPublicListingsByShopSlug,
  fetchRecentlyViewedListings,
  type PublicListingDetail,
} from "@/services/listings";

const RECENTLY_VIEWED_STORAGE_KEY = "ayokah:recently-viewed:v1";
const tabs = [
  { id: "description", label: "Description" },
  { id: "reviews", label: "Reviews" },
  { id: "recommendations", label: "Recommendations" },
  { id: "seller", label: "Seller" },
] as const;

type ListingTab = (typeof tabs)[number]["id"];

interface ListingDiscoveryProps {
  listing: PublicListingDetail;
  countryCode?: string | null;
}

function getAttributeEntries(attributes: Record<string, unknown> | null) {
  return Object.entries(attributes ?? {})
    .map(([name, value]) => {
      const displayValue = Array.isArray(value)
        ? value.map(String).join(", ")
        : String(value ?? "");
      return [name, displayValue] as const;
    })
    .filter(([, value]) => value.length > 0);
}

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

export function ListingDiscovery({
  listing,
  countryCode,
}: ListingDiscoveryProps) {
  const [activeTab, setActiveTab] = useState<ListingTab>("description");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const categorySlug =
    listing.parent_category?.slug ?? listing.category?.slug ?? null;
  const categoryName =
    listing.parent_category?.name ?? listing.category?.name ?? "category";
  const requestContext = { countryCode };

  const recentHistoryQuery = useQuery({
    queryKey: ["recently-viewed-listing-ids", listing.id],
    queryFn: () => {
      let previousIds: number[] = [];
      try {
        previousIds = readRecentListingIds(
          window.localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY),
        ).filter((id) => id !== listing.id);
      } catch (error) {
        console.error("Could not access recently viewed listing IDs.", error);
      }

      try {
        window.localStorage.setItem(
          RECENTLY_VIEWED_STORAGE_KEY,
          JSON.stringify([listing.id, ...previousIds].slice(0, 20)),
        );
      } catch (error) {
        console.error("Could not save recently viewed listing IDs.", error);
      }
      return previousIds.slice(0, 20);
    },
    staleTime: Infinity,
  });
  const recentListingIds = recentHistoryQuery.data ?? [];

  const recentListingsQuery = useQuery({
    queryKey: ["recently-viewed-listings", recentListingIds, countryCode],
    queryFn: ({ signal }) =>
      fetchRecentlyViewedListings(recentListingIds, signal, requestContext),
    enabled: recentHistoryQuery.isSuccess && recentListingIds.length > 0,
    staleTime: 60_000,
  });

  const categoryListingsQuery = useQuery({
    queryKey: ["item-parent-category-listings", categorySlug, listing.id, countryCode],
    queryFn: ({ signal }) =>
      fetchCategoryListingsBySlug(
        categorySlug ?? "",
        { limit: 20 },
        signal,
        requestContext,
      ),
    enabled: Boolean(categorySlug),
    staleTime: 60_000,
  });

  const recommendationsQuery = useQuery({
    queryKey: ["item-recommendations", listing.id, countryCode],
    queryFn: ({ signal }) =>
      fetchListingRecommendations(10, listing.id, signal, requestContext),
    enabled: activeTab === "recommendations",
    staleTime: 60_000,
  });

  const boughtTogetherQuery = useQuery({
    queryKey: ["item-bought-together", listing.id, countryCode],
    queryFn: ({ signal }) =>
      fetchBoughtTogetherListings(listing.id, 6, signal, requestContext),
    enabled: activeTab === "recommendations",
    staleTime: 60_000,
  });

  const sellerListingsQuery = useQuery({
    queryKey: ["seller-public-listings", listing.shop?.slug, listing.id, countryCode],
    queryFn: ({ signal }) =>
      fetchPublicListingsByShopSlug(
        listing.shop?.slug ?? "",
        { limit: 7 },
        signal,
        requestContext,
      ),
    enabled: activeTab === "seller" && Boolean(listing.shop?.slug),
    staleTime: 60_000,
  });

  const categoryListings = (categoryListingsQuery.data?.items ?? [])
    .filter((item) => item.id !== listing.id)
    .slice(0, 20);
  const recommendations = (recommendationsQuery.data?.items ?? [])
    .filter((item) => item.id !== listing.id)
    .slice(0, 10);
  const sellerListings = (sellerListingsQuery.data?.items ?? [])
    .filter((item) => item.id !== listing.id)
    .slice(0, 6);
  const attributeEntries = getAttributeEntries(listing.attributes);
  const location = [listing.shop?.state, listing.shop?.country]
    .filter(Boolean)
    .join(", ");

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const currentIndex = tabs.findIndex((tab) => tab.id === activeTab);
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (currentIndex + direction + tabs.length) % tabs.length;
    const nextTab = tabs[nextIndex];
    setActiveTab(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <>


      <section className="mt-10">
        <div
          role="tablist"
          aria-label="Listing information"
          className="flex gap-2 overflow-x-auto border-b border-border"
        >
          {tabs.map((tab, index) => (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              id={`listing-tab-${tab.id}`}
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`listing-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={handleTabKeyDown}
              className={`min-h-12 shrink-0 border-b-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          id={`listing-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`listing-tab-${activeTab}`}
          tabIndex={0}
          className="min-h-48 py-6"
        >
          {activeTab === "description" && (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(250px,0.8fr)]">
              <section aria-labelledby="listing-description-heading">
                <h2
                  id="listing-description-heading"
                  className="font-heading text-xl font-bold text-foreground"
                >
                  About this {listing.type}
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted">
                  {listing.description?.trim() ||
                    "The seller has not added a description yet."}
                </p>
              </section>

              {attributeEntries.length > 0 && (
                <section aria-labelledby="listing-attributes-heading">
                  <h2
                    id="listing-attributes-heading"
                    className="font-heading text-xl font-bold text-foreground"
                  >
                    Product details
                  </h2>
                  <dl className="mt-3 divide-y divide-border">
                    {attributeEntries.map(([name, value]) => (
                      <div
                        key={name}
                        className="grid grid-cols-[minmax(100px,0.7fr)_minmax(0,1.3fr)] gap-4 py-3 text-sm first:pt-0 last:pb-0"
                      >
                        <dt className="capitalize text-muted">
                          {name.replaceAll("_", " ")}
                        </dt>
                        <dd className="wrap-break-word font-medium text-foreground">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="rounded-2xl border border-border bg-surface px-5 py-6">
              <h2 className="font-heading text-xl font-bold text-foreground">
                Customer reviews
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Reviews for individual listings are not available yet.
              </p>
            </div>
          )}

          {activeTab === "recommendations" && (
            <>
              <ListingCollection
                title="Recommended for you"
                items={recommendations}
                layout="horizontal"
                isLoading={recommendationsQuery.isPending}
                errorMessage={
                  recommendationsQuery.isError
                    ? "Recommendations could not be loaded."
                    : undefined
                }
                emptyMessage="No recommendations are available yet."
              />
              <ListingCollection
                title="Frequently bought together"
                items={boughtTogetherQuery.data?.items ?? []}
                layout="horizontal"
                isLoading={boughtTogetherQuery.isPending}
                errorMessage={
                  boughtTogetherQuery.isError
                    ? "Frequently bought together listings could not be loaded."
                    : undefined
                }
                emptyMessage="No related listings are available yet."
              />
            </>
          )}

          {activeTab === "seller" && (
            <>
              {listing.shop ? (
                <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
                  <h2 className="font-heading text-xl font-bold text-foreground">
                    {listing.shop.name}
                  </h2>
                  {location && (
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                      <MapPin size={16} aria-hidden="true" />
                      {location}
                    </p>
                  )}
                  <Link
                    href={`/shop/${encodeURIComponent(listing.shop.slug)}`}
                    className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Visit seller shop
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </section>
              ) : (
                <p className="rounded-2xl border border-border px-5 py-6 text-sm text-muted">
                  Seller information is not available.
                </p>
              )}
              {listing.shop && (
                <ListingCollection
                  title={`More from ${listing.shop.name}`}
                  items={sellerListings}
                  layout="horizontal"
                  viewMoreHref={`/shop/${encodeURIComponent(listing.shop.slug)}`}
                  viewMoreLabel="View seller shop"
                  isLoading={sellerListingsQuery.isPending}
                  errorMessage={
                    sellerListingsQuery.isError
                      ? "Seller listings could not be loaded."
                      : undefined
                  }
                  emptyMessage="This seller has no other active listings yet."
                />
              )}
            </>
          )}
        </div>
        {tabs
          .filter((tab) => tab.id !== activeTab)
          .map((tab) => (
            <div
              key={tab.id}
              id={`listing-panel-${tab.id}`}
              role="tabpanel"
              aria-labelledby={`listing-tab-${tab.id}`}
              hidden
            />
          ))}
      </section>

       <ListingCollection
        title="Recently viewed"
        items={recentListingsQuery.data?.items ?? []}
        layout="horizontal"
        isLoading={recentHistoryQuery.isPending || recentListingsQuery.isPending}
        errorMessage={
          recentListingsQuery.isError
            ? "Recently viewed listings could not be loaded."
            : undefined
        }
        emptyMessage="Items you view on this device will appear here."
      />

      {categorySlug && (
        <ListingCollection
          title={`More in ${categoryName}`}
          items={categoryListings}
          layout="horizontal"
          viewMoreHref={`/category/${encodeURIComponent(categorySlug)}`}
          isLoading={categoryListingsQuery.isPending}
          errorMessage={
            categoryListingsQuery.isError
              ? "Category listings could not be loaded."
              : undefined
          }
          emptyMessage="There are no other listings in this category yet."
        />
      )}
    </>
  );
}
