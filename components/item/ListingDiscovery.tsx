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
import { RichTextContent } from "@/components/common/RichTextContent";
import {
  fetchBoughtTogetherListings,
  fetchCategoryListingsBySlug,
  fetchListingRecommendations,
  fetchPublicListingsByShopSlug,
  fetchRelatedListings,
  getListingDescription,
  type PublicListingDetail,
} from "@/services/listings";
import { RecentlyViewedListings } from "@/components/item/RecentlyViewedListings";

const tabs = [
  { id: "description", label: "Description" },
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

export function ListingDiscovery({
  listing,
  countryCode,
}: ListingDiscoveryProps) {
  const [selectedTab, setSelectedTab] = useState<ListingTab>("description");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const categorySlug =
    listing.parent_category?.slug ?? listing.category?.slug ?? null;
  const categoryName =
    listing.parent_category?.name ?? listing.category?.name ?? "category";
  const requestContext = { countryCode };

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
    staleTime: 60_000,
  });

  const relatedQuery = useQuery({
    queryKey: ["item-related", listing.id, countryCode],
    queryFn: ({ signal }) =>
      fetchRelatedListings(listing.id, 6, signal, requestContext),
    staleTime: 60_000,
  });

  const boughtTogetherQuery = useQuery({
    queryKey: ["item-bought-together", listing.id, countryCode],
    queryFn: ({ signal }) =>
      fetchBoughtTogetherListings(listing.id, 6, signal, requestContext),
    enabled: listing.type !== "service",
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
    enabled: selectedTab === "seller" && Boolean(listing.shop?.slug),
    staleTime: 60_000,
  });

  const categoryListings = (categoryListingsQuery.data?.items ?? [])
    .filter((item) => item.id !== listing.id)
    .slice(0, 20);
  const recommendations = (recommendationsQuery.data?.items ?? [])
    .filter((item) => item.id !== listing.id)
    .slice(0, 10);
  const relatedItems = relatedQuery.data?.items ?? [];
  const recommendationsPending =
    recommendationsQuery.isPending || relatedQuery.isPending;
  const showRecommendationsTab =
    recommendationsPending ||
    recommendations.length > 0 ||
    relatedItems.length > 0;
  const activeTab =
    selectedTab === "recommendations" && !showRecommendationsTab
      ? "description"
      : selectedTab;
  const visibleTabs = tabs.filter(
    (tab) => tab.id !== "recommendations" || showRecommendationsTab,
  );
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
    const currentIndex = visibleTabs.findIndex((tab) => tab.id === activeTab);
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex =
      (currentIndex + direction + visibleTabs.length) % visibleTabs.length;
    const nextTab = visibleTabs[nextIndex];
    setSelectedTab(nextTab.id);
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
          {visibleTabs.map((tab, index) => (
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
              onClick={() => setSelectedTab(tab.id)}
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
                <RichTextContent
                  content={getListingDescription(listing)?.trim()}
                />
              </section>

              {attributeEntries.length > 0 && (
                <section aria-labelledby="listing-attributes-heading">
                  <h2
                    id="listing-attributes-heading"
                    className="font-heading text-xl font-bold text-foreground"
                  >
                    {listing.type === "service" ? "Service details" : "Dimensions"}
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

          {activeTab === "recommendations" && (
            <>
              {relatedItems.length > 0 && (
                <ListingCollection
                  title="Related items"
                  items={relatedItems}
                  layout="horizontal"
                />
              )}
              {recommendations.length > 0 && (
                <ListingCollection
                  title="Recommended for you"
                  items={recommendations}
                  layout="horizontal"
                />
              )}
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
        {visibleTabs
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

      {listing.type !== "service" && (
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
      )}

      <RecentlyViewedListings
        currentListingId={listing.id}
        countryCode={countryCode}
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
