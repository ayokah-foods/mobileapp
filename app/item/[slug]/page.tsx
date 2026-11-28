import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { isAxiosError } from "axios";
import { ArrowRight, BadgeCheck, MapPin, PackageCheck, Tag } from "lucide-react";
import { cache } from "react";
import { ProductImageGallery } from "@/components/item/ProductImageGallery";
import {
  fetchPublicListingDetail,
  type PublicListingDetail,
} from "@/services/listings";

const SITE_URL = "https://ayokah.co.uk";

export const instant = false;

const getListingBySlug = cache(async (slug: string) => {
  const requestHeaders = await headers();
  const countryCode =
    requestHeaders.get("cf-ipcountry") ??
    requestHeaders.get("x-vercel-ip-country") ??
    requestHeaders.get("cloudfront-viewer-country") ??
    requestHeaders.get("x-country-code");

  return fetchPublicListingDetail(slug, {
    forwardedFor: requestHeaders.get("x-forwarded-for"),
    countryCode,
  });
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
      listing.images[0]?.url;
    const description =
      listing.description?.slice(0, 155) ||
      `Explore ${listing.title} from trusted Àyòkáh sellers.`;
    const url = `${SITE_URL}/item/${encodeURIComponent(listing.slug)}`;

    return {
      title: listing.title,
      description,
      alternates: { canonical: url },
      openGraph: {
        type: "website",
        url,
        title: listing.title,
        description,
        ...(image ? { images: [{ url: image, alt: listing.title }] } : {}),
      },
      twitter: {
        card: "summary_large_image",
        title: listing.title,
        description,
        ...(image ? { images: [image] } : {}),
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
  const currentPrice =
    listing.display_sales_price ?? listing.display_regular_price;
  const attributeEntries = getAttributeEntries(listing.attributes);
  const canonicalUrl = `${SITE_URL}/item/${encodeURIComponent(listing.slug)}`;
  const productJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": listing.type === "service" ? "Service" : "Product",
    name: listing.title,
    description: listing.description ?? undefined,
    image: listing.images.map((image) => image.url),
    category: listing.category?.name,
    ...(listing.shop
      ? { brand: { "@type": "Brand", name: listing.shop.name } }
      : {}),
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: listing.display_currency,
      price: currentPrice,
      availability:
        listing.type === "service" || listing.stock_quantity > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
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
          <ProductImageGallery title={listing.title} images={listing.images} />

          <section className="min-w-0">
            <div className="rounded-3xl border border-border bg-background p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
                  {listing.type}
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
                <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
                  <BadgeCheck
                    size={17}
                    className="text-primary"
                    aria-hidden="true"
                  />
                  Sold by{" "}
                  <span className="font-semibold text-foreground">
                    {listing.shop.name}
                  </span>
                  {(listing.shop.state || listing.shop.country) && (
                    <>
                      <MapPin size={15} aria-hidden="true" />
                      {[listing.shop.state, listing.shop.country]
                        .filter(Boolean)
                        .join(", ")}
                    </>
                  )}
                </p>
              )}

              <div className="mt-6 border-y border-border py-5">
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

              <div className="mt-5 flex items-center gap-2 text-sm">
                <PackageCheck
                  size={18}
                  className={
                    listing.type === "service" || listing.stock_quantity > 0
                      ? "text-primary"
                      : "text-muted"
                  }
                  aria-hidden="true"
                />
                {listing.type === "service"
                  ? "Available from this seller"
                  : listing.stock_quantity > 0
                    ? `${listing.stock_quantity} in stock`
                    : "Currently out of stock"}
              </div>

              {listing.video_url && (
                <a
                  href={listing.video_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  Watch product video
                </a>
              )}
            </div>

            {attributeEntries.length > 0 && (
              <section className="mt-5 rounded-3xl border border-border bg-background p-5 shadow-sm sm:p-6">
                <h2 className="font-heading text-lg font-bold text-foreground">
                  Product details
                </h2>
                <dl className="mt-4 divide-y divide-border">
                  {attributeEntries.map(([name, value]) => (
                    <div
                      key={name}
                      className="grid grid-cols-[minmax(100px,0.7fr)_minmax(0,1.3fr)] gap-4 py-3 text-sm first:pt-0 last:pb-0"
                    >
                      <dt className="capitalize text-muted">
                        {name.replaceAll("_", " ")}
                      </dt>
                      <dd className="break-words font-medium text-foreground">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {listing.description && (
              <section className="mt-5 rounded-3xl border border-border bg-background p-5 shadow-sm sm:p-6">
                <h2 className="font-heading text-lg font-bold text-foreground">
                  About this {listing.type}
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted">
                  {listing.description}
                </p>
              </section>
            )}
          </section>
        </div>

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