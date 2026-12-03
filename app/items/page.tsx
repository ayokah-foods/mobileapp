import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CategoryProducts } from "@/components/category/CategoryProducts";
import { fetchPublicListings } from "@/services/listings";

const SITE_URL = "https://ayokah.co.uk";

export const instant = false;

export const metadata: Metadata = {
  title: "Browse products",
  description: "Discover products and services from trusted Àyòkáh sellers.",
  alternates: { canonical: "/items" },
  openGraph: {
    type: "website",
    url: "/items",
    title: "Browse products",
    description: "Discover products and services from trusted Àyòkáh sellers.",
  },
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[]; search?: string | string[] }>;
}) {
  const { type, search } = await searchParams;
  const initialSearch = (Array.isArray(search) ? search[0] : search)?.trim().slice(0, 100) ?? "";
  const requestedType = Array.isArray(type) ? type[0] : type;
  const listingType =
    requestedType === "service" || requestedType === "product"
      ? requestedType
      : undefined;
  const requestHeaders = await headers();
  const countryCode =
    requestHeaders.get("cf-ipcountry") ??
    requestHeaders.get("x-vercel-ip-country") ??
    requestHeaders.get("cloudfront-viewer-country") ??
    requestHeaders.get("x-country-code");
  const initialListings = await fetchPublicListings(
    {
      limit: 20,
      offset: 0,
      listingType,
      search: initialSearch || undefined,
    },
    undefined,
    {
      forwardedFor: requestHeaders.get("x-forwarded-for"),
      countryCode,
    },
  );
  const breadcrumbJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "Products",
        item: `${SITE_URL}/items`,
      },
    ],
  }).replace(/</g, "\\u003c");

  return (
    <div className="flex-1 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }}
        />
        <nav aria-label="Breadcrumb" className="mb-5">
          <ol className="flex items-center gap-2 text-xs font-medium text-muted">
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
            <li aria-current="page" className="text-foreground">
              Products
            </li>
          </ol>
        </nav>

        <header className="mb-8 rounded-3xl border border-border bg-linear-to-br from-surface via-background to-surface p-6 shadow-sm sm:p-8">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Browse products
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
            Discover products and services from trusted Àyòkáh sellers.
          </p>
        </header>

        <CategoryProducts
          key={`${listingType ?? "all"}:${initialSearch}`}
          categoryName="all products"
          countryCode={countryCode}
          initialPage={initialListings}
          initialListingType={listingType ?? "all"}
          initialSearch={initialSearch}
        />
      </div>
    </div>
  );
}
