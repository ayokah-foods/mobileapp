import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { isAxiosError } from "axios";
import { ArrowRight, PackageCheck, Star, Tag } from "lucide-react";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { ProductImageGallery } from "@/components/item/ProductImageGallery";
import { ListingDiscovery } from "@/components/item/ListingDiscovery";
import { ListingPurchaseActions } from "@/components/item/ListingPurchaseActions";
import { ServiceListingDetails } from "@/components/item/ServiceListingDetails";
import {
  fetchPublicListingDetail,
  getListingDescription,
  type PublicListingDetail,
} from "@/services/listings";
import {
  truncateMetadataText,
  truncatePageTitle,
} from "@/lib/seoMetadata";

const SITE_URL = "https://ayokah.co.uk";

export const instant = false;

const fetchListingDetailCached = unstable_cache(
  async (slug: string, countryCode: string) =>
    fetchPublicListingDetail(slug, {
      countryCode: countryCode || undefined,
    }),
  ["listing-detail-v1"],
  { revalidate: 60, tags: ["listing-detail"] },
);

const getListingBySlug = cache(async (slug: string) => {
  const requestHeaders = await headers();
  const countryCode =
    requestHeaders.get("cf-ipcountry") ??
    requestHeaders.get("x-vercel-ip-country") ??
    requestHeaders.get("cloudfront-viewer-country") ??
    requestHeaders.get("x-country-code");

  return fetchListingDetailCached(slug, countryCode ?? "");
});

function isListingNotFound(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}

function formatCurrency(amount: number, currency: string): string {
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

function getDiscountPercent(listing: PublicListingDetail): number | null {
  if (
    listing.display_sales_price === null ||
    listing.display_regular_price <= 0 ||
    listing.display_sales_price >= listing.display_regular_price
  ) {
    return null;
  }
  return Math.round(
    ((listing.display_regular_price - listing.display_sales_price) /
      listing.display_regular_price) *
      100,
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const listing = await getListingBySlug(slug);
    const image =
      listing.images.find((item) => item.is_primary)?.url ??
      listing.images[0]?.url ??
      "/twitter_bg.png";
    const title = truncatePageTitle(listing.title);
    const listingDescription = getListingDescription(listing)?.trim();
    const description = truncateMetadataText(
      `${listing.title}. ${
        listingDescription ||
        `Shop this ${listing.type} from ${listing.shop?.name ?? "trusted sellers"} on Àyòkáh.`
      }`,
      155,
    );
    const url = `${SITE_URL}/item/${encodeURIComponent(listing.slug)}`;

    return {
      title,
      description,
      ...(listing.keywords?.length ? { keywords: listing.keywords } : {}),
      alternates: { canonical: url },
      openGraph: {
        type: "website",
        url,
        title,
        description,
        images: [{ url: image, alt: listing.title }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [image],
      },
    };
  } catch (error) {
    if (isListingNotFound(error)) {
      return { title: "Listing not found", robots: { index: false } };
    }
    throw error;
  }
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let listing: PublicListingDetail;
  try {
    listing = await getListingBySlug(slug);
  } catch (error) {
    if (isListingNotFound(error)) notFound();
    throw error;
  }

  const discountPercent = getDiscountPercent(listing);
  const stockStatusClass =
    listing.stock_quantity <= 5
      ? "stock-status-low"
      : listing.stock_quantity <= 50
        ? "stock-status-medium"
        : "stock-status-high";
  const currentPrice =
    listing.display_sales_price ?? listing.display_regular_price;
  const requestHeaders = await headers();
  const countryCode =
    requestHeaders.get("cf-ipcountry") ??
    requestHeaders.get("x-vercel-ip-country") ??
    requestHeaders.get("cloudfront-viewer-country") ??
    requestHeaders.get("x-country-code");
  const canonicalUrl = `${SITE_URL}/item/${encodeURIComponent(listing.slug)}`;
  const productReviews = listing.reviews.map((review) => ({
    "@type": "Review",
    author: { "@type": "Person", name: review.author },
    datePublished: review.created_at,
    reviewBody: review.comment,
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.rating,
      bestRating: 5,
      worstRating: 1,
    },
  }));
  const productJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": listing.type === "service" ? "Service" : "Product",
    name: listing.title,
    description: getListingDescription(listing) ?? undefined,
    image: listing.images.map((image) => image.url),
    category: listing.category?.name,
    ...(listing.shop
      ? listing.type === "service"
        ? { provider: { "@type": "Organization", name: listing.shop.name } }
        : { brand: { "@type": "Brand", name: listing.shop.name } }
      : {}),
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: listing.display_currency,
      price: currentPrice,
      ...(listing.type !== "service"
        ? {
            availability:
              listing.stock_quantity > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
            hasMerchantReturnPolicy: {
              "@id": `${SITE_URL}/#merchant-return-policy`,
            },
            shippingDetails: {
              "@type": "OfferShippingDetails",
              hasShippingService: { "@id": `${SITE_URL}/#uk-shipping` },
            },
          }
        : {}),
    },
    ...(listing.review_count > 0 &&
    listing.average_rating !== null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: listing.average_rating,
            reviewCount: listing.review_count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(productReviews.length ? { review: productReviews } : {}),
  }).replace(/</g, "\\u003c");

  return (
    <div className="flex-1 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: productJsonLd }}
        />
        <nav aria-label="Breadcrumb" className="mb-5">
          <ol className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted sm:text-sm">
            <li>
              <Link
                href="/"
                className="transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
              >
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ArrowRight size={13} />
            </li>
            <li>
              <Link
                href="/items"
                className="transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
              >
                Listings
              </Link>
            </li>
            {listing.category && (
              <>
                <li aria-hidden="true">
                  <ArrowRight size={13} />
                </li>
                <li>
                  <Link
                    href={`/category/${encodeURIComponent(listing.category.slug)}`}
                    className="transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {listing.category.name}
                  </Link>
                </li>
              </>
            )}
            <li aria-hidden="true">
              <ArrowRight size={13} />
            </li>
            <li
              aria-current="page"
              className="max-w-[45vw] truncate text-foreground"
            >
              {listing.title}
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)] lg:gap-10">
          <ProductImageGallery
            title={listing.title}
            images={listing.images}
            videoUrl={listing.video_url}
            kind={listing.type}
          />

          {listing.type === "service" ? (
            <ServiceListingDetails
              listing={listing}
              price={formatCurrency(currentPrice, listing.display_currency)}
              regularPrice={
                discountPercent !== null
                  ? formatCurrency(listing.display_regular_price, listing.display_currency)
                  : null
              }
            />
          ) : (
          <section className="min-w-0">
            <div className="rounded-3xl border border-border bg-background p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className={stockStatusClass}>
                  <PackageCheck
                    size={14}
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap">
                    {listing.stock_quantity > 0
                      ? `${listing.stock_quantity} in stock`
                      : "Out of stock"}
                  </span>
                </span>
                {discountPercent !== null && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-tertiary/10 px-3 py-1 text-xs font-bold text-tertiary">
                    <Tag size={13} aria-hidden="true" />
                    {discountPercent}% off
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-heading text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
                {listing.title}
              </h1>

              {listing.shop && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  {listing.review_count > 0 &&
                  listing.average_rating !== null ? (
                    <>
                      <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                        <Star
                          size={17}
                          className="fill-primary text-primary"
                          aria-hidden="true"
                        />
                        {listing.average_rating.toFixed(1)}
                      </span>
                      <span className="text-muted">
                        {listing.review_count.toLocaleString()}{" "}
                        {listing.review_count === 1 ? "review" : "reviews"}
                      </span>
                    </>
                  ) : (
                    <span className="text-muted">No item reviews yet</span>
                  )}
                  <span className="text-muted" aria-hidden="true">
                    ·
                  </span>
                  <Link
                    href={`/shop/${listing.shop.slug}`}
                    className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    More from this seller
                  </Link>
                </div>
              )}

              <div className="mt-2 py-5">
                <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
                  <p className="font-heading text-3xl font-bold text-primary sm:text-4xl">
                    {formatCurrency(currentPrice, listing.display_currency)}
                  </p>
                  {discountPercent !== null && (
                    <p className="pb-1 text-base text-muted line-through">
                      {formatCurrency(
                        listing.display_regular_price,
                        listing.display_currency,
                      )}
                    </p>
                  )}
                </div>
                {discountPercent !== null && (
                  <p className="mt-1 text-sm font-medium text-tertiary">
                    You save{" "}
                    {formatCurrency(
                      listing.display_regular_price - currentPrice,
                      listing.display_currency,
                    )}
                  </p>
                )}
              </div>
              <ListingPurchaseActions listing={listing} />
            </div>

          </section>
          )}
        </div>

        {listing.reviews.length > 0 && (
          <section
            aria-labelledby="item-reviews-heading"
            className="mt-8 rounded-3xl border border-border bg-background p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="item-reviews-heading"
                  className="font-heading text-xl font-bold sm:text-2xl"
                >
                  Customer reviews
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Verified purchase reviews for this item.
                </p>
              </div>
              {listing.average_rating !== null && (
                <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-2 font-semibold text-primary">
                  <span
                    role="img"
                    aria-label={`${listing.average_rating.toFixed(1)} out of 5 stars`}
                    className="inline-flex items-center gap-0.5"
                  >
                    {Array.from({ length: 5 }, (_, index) => (
                      <Star
                        key={index}
                        className={
                          index < Math.round(listing.average_rating ?? 0)
                            ? "size-4 fill-primary text-primary"
                            : "size-4 text-border"
                        }
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                  {listing.average_rating.toFixed(1)} / 5
                </p>
              )}
            </div>
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {listing.reviews.map((review) => (
                <article
                  key={`${review.author}-${review.created_at}`}
                  className="rounded-2xl bg-surface p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold">{review.author}</p>
                    <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                      <span
                        role="img"
                        aria-label={`${review.rating} out of 5 stars`}
                        className="inline-flex items-center gap-0.5"
                      >
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star
                            key={index}
                            className={
                              index < review.rating
                                ? "size-4 fill-primary text-primary"
                                : "size-4 text-border"
                            }
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                      {review.rating}/5
                    </p>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-foreground">
                    {review.comment}
                  </p>
                  <time
                    dateTime={review.created_at}
                    className="mt-3 block text-xs text-muted"
                  >
                    {new Intl.DateTimeFormat("en-GB", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }).format(new Date(review.created_at))}
                  </time>
                </article>
              ))}
            </div>
          </section>
        )}

        <ListingDiscovery listing={listing} countryCode={countryCode} />

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-4">
          <p className="text-sm text-muted">
            Discover more products and services from Àyòkáh sellers.
          </p>
          <Link
            href="/items"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Browse all listings
          </Link>
        </div>
      </div>
    </div>
  );
}
