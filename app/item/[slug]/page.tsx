import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowRight, BadgePercent, PackageCheck, Store } from "lucide-react";
import { ListingGallery } from "@/components/listings/ListingGallery";
import {
  fetchPublicListingBySlug,
  type PublicListingDetail,
} from "@/services/listings";

const SITE_URL = "https://ayokah.co.uk";
export const instant = false;

type ItemPageProps = {
  params: Promise<{ slug: string }>;
};

const getListingBySlug = cache(
  (slug: string, forwardedFor: string | null, countryCode: string | null) =>
    fetchPublicListingBySlug(slug, { forwardedFor, countryCode }),
);

async function getListing(slug: string): Promise<PublicListingDetail | null> {
  const requestHeaders = await headers();
  const countryCode =
    requestHeaders.get("cf-ipcountry") ??
    requestHeaders.get("x-vercel-ip-country") ??
    requestHeaders.get("cloudfront-viewer-country") ??
    requestHeaders.get("x-country-code");
  return getListingBySlug(
    slug,
    requestHeaders.get("x-forwarded-for"),
    countryCode,
  );
}

function getPlainText(value: string | null | undefined): string {
  return (
    value
      ?.replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim() ?? ""
  );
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

function getPrimaryImage(listing: PublicListingDetail): string | undefined {
  return (
    listing.images.find((image) => image.is_primary)?.url ??
    listing.images[0]?.url
  );
}

export async function generateMetadata({
  params,
}: ItemPageProps): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListing(slug);
  if (!listing) {
    return {
      title: "Listing not found",
      robots: { index: false, follow: true },
    };
  }

  const title = `${listing.title} | Àyòkáh`;
  const description =
    getPlainText(listing.description).slice(0, 160) ||
    `View ${listing.title} from ${listing.shop?.name ?? "an Àyòkáh seller"}.`;
  const canonical = `/item/${encodeURIComponent(listing.slug)}`;
  const image = getPrimaryImage(listing);

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

function formatAttributeName(name: string): string {
  return name
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function ItemPage({ params }: ItemPageProps) {
  const { slug } = await params;
  const listing = await getListing(slug);
  if (!listing) notFound();

  const salePrice = listing.display_sales_price;
  const hasDiscount =
    salePrice !== null && salePrice < listing.display_regular_price;
  const currentPrice = hasDiscount
    ? salePrice
    : listing.display_regular_price;
  const discountPercent = hasDiscount
    ? Math.round(
        ((listing.display_regular_price - salePrice) /
          listing.display_regular_price) *
          100,
      )
    : 0;
  const description = getPlainText(listing.description);
  const itemUrl = new URL(
    `/item/${encodeURIComponent(listing.slug)}`,
    SITE_URL,
  ).toString();
  const productJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    description,
    image: listing.images.map((item) => item.url),
    url: itemUrl,
    ...(listing.shop
      ? { brand: { "@type": "Brand", name: listing.shop.name } }
      : {}),
    offers: {
      "@type": "Offer",
      url: itemUrl,
      priceCurrency: listing.display_currency,
      price: currentPrice,
      availability:
        listing.type === "service" || listing.stock_quantity > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  }).replace(/</g, "\\u003c");

  const attributeEntries = Object.entries(listing.attributes ?? {}).flatMap(
    ([name, value]) => {
      const values = Array.isArray(value) ? value : [value];
      const labels = values
        .map((item) => String(item).trim())
        .filter(Boolean);
      return labels.length ? [[name, labels] as const] : [];
    },
  );

  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: productJsonLd }}
        />

        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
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
                Products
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
              className="max-w-48 truncate text-foreground"
            >
              {listing.title}
            </li>
          </ol>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)] lg:gap-12">
          <ListingGallery images={listing.images} title={listing.title} />

          <section aria-labelledby="listing-title" className="min-w-0">
            {listing.category && (
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">
                {listing.category.name}
              </p>
            )}
            <h1
              id="listing-title"
              className="font-heading text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
            >
              {listing.title}
            </h1>

            {listing.shop && (
              <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                <Store size={16} aria-hidden="true" />
                Sold by{" "}
                <span className="font-semibold text-foreground">
                  {listing.shop.name}
                </span>
              </p>
            )}

            <div className="mt-6 rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-3xl font-extrabold tracking-tight text-primary">
                  {formatCurrency(currentPrice, listing.display_currency)}
                </p>
                {hasDiscount && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-tertiary/10 px-2.5 py-1 text-xs font-bold text-tertiary">
                    <BadgePercent size={14} aria-hidden="true" />
                    Save {discountPercent}%
                  </span>
                )}
              </div>
              {hasDiscount && (
                <p className="mt-1 text-sm text-muted">
                  Regular price{" "}
                  <span className="line-through">
                    {formatCurrency(
                      listing.display_regular_price,
                      listing.display_currency,
                    )}
                  </span>
                </p>
              )}
              {listing.type === "product" && (
                <p
                  className={`mt-4 flex items-center gap-2 text-sm font-medium ${
                    listing.stock_quantity > 0 ? "text-primary" : "text-tertiary"
                  }`}
                >
                  <PackageCheck size={17} aria-hidden="true" />
                  {listing.stock_quantity > 0
                    ? listing.stock_quantity < 5
                      ? `Only ${listing.stock_quantity} left in stock`
                      : "In stock"
                    : "Currently out of stock"}
                </p>
              )}
            </div>

            {attributeEntries.length > 0 && (
              <section className="mt-7" aria-labelledby="listing-options-heading">
                <h2
                  id="listing-options-heading"
                  className="text-sm font-bold text-foreground"
                >
                  Item details
                </h2>
                <dl className="mt-3 divide-y divide-border rounded-2xl border border-border">
                  {attributeEntries.map(([name, values]) => (
                    <div
                      key={name}
                      className="grid grid-cols-[minmax(100px,0.35fr)_1fr] gap-3 px-4 py-3 text-sm"
                    >
                      <dt className="font-medium text-muted">
                        {formatAttributeName(name)}
                      </dt>
                      <dd className="text-foreground">{values.join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {description && (
              <section className="mt-7" aria-labelledby="description-heading">
                <h2
                  id="description-heading"
                  className="text-sm font-bold text-foreground"
                >
                  Description
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-7 text-muted">
                  {description}
                </p>
              </section>
            )}

            {listing.video_url && (
              <a
                href={listing.video_url}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Watch item video
              </a>
            )}
          </section>
        </div>

      </div>
    </main>
  );
}
