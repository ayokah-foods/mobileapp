import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAxiosError } from "axios";
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import { cache } from "react";
import { ListingCollection } from "@/components/item/ListingCollection";
import { fetchPublicListingsByShopSlug } from "@/services/listings";
import {
  fetchPublicShopBySlug,
  type PublicShop,
} from "@/services/shops";

const SITE_URL = "https://ayokah.co.uk";

export const instant = false;

type ShopPageProps = {
  params: Promise<{ slug: string }>;
};

const getShopBySlug = cache((slug: string) => fetchPublicShopBySlug(slug));

function isShopNotFound(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}

export async function generateMetadata({
  params,
}: ShopPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const shop = await getShopBySlug(slug);
    const description =
      shop.headline?.trim() ||
      shop.description?.slice(0, 155) ||
      `Explore products and services from ${shop.name} on Àyòkáh.`;
    const url = `${SITE_URL}/shop/${encodeURIComponent(shop.slug)}`;

    return {
      title: shop.name,
      description,
      alternates: { canonical: url },
      openGraph: {
        type: "website",
        url,
        title: shop.name,
        description,
        ...(shop.banner_url
          ? { images: [{ url: shop.banner_url, alt: shop.name }] }
          : {}),
      },
    };
  } catch (error) {
    if (isShopNotFound(error)) {
      return { title: "Shop not found", robots: { index: false } };
    }
    throw error;
  }
}

export default async function ShopPage({ params }: ShopPageProps) {
  const { slug } = await params;
  let shop: PublicShop;
  try {
    shop = await getShopBySlug(slug);
  } catch (error) {
    if (isShopNotFound(error)) notFound();
    throw error;
  }

  const requestHeaders = await headers();
  const countryCode =
    requestHeaders.get("cf-ipcountry") ??
    requestHeaders.get("x-vercel-ip-country") ??
    requestHeaders.get("cloudfront-viewer-country") ??
    requestHeaders.get("x-country-code");
  const listings = await fetchPublicListingsByShopSlug(
    shop.slug,
    { limit: 24 },
    undefined,
    {
      forwardedFor: requestHeaders.get("x-forwarded-for"),
      countryCode,
    },
  );
  const location = [shop.city, shop.state, shop.country]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="flex-1 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <li>
              <Link href="/" className="hover:text-primary">
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ArrowRight size={14} />
            </li>
            <li>
              <Link href="/items" className="hover:text-primary">
                Listings
              </Link>
            </li>
            <li aria-hidden="true">
              <ArrowRight size={14} />
            </li>
            <li aria-current="page" className="text-foreground">
              {shop.name}
            </li>
          </ol>
        </nav>

        <header className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-3xl font-bold text-foreground">
              {shop.name}
            </h1>
            {shop.is_verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <BadgeCheck size={15} aria-hidden="true" />
                Verified seller
              </span>
            )}
          </div>
          {(shop.headline || location) && (
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
              {shop.headline && <p>{shop.headline}</p>}
              {location && (
                <p className="inline-flex items-center gap-2">
                  <MapPin size={16} aria-hidden="true" />
                  {location}
                </p>
              )}
            </div>
          )}
          {shop.description && (
            <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-7 text-muted">
              {shop.description}
            </p>
          )}
          {shop.vacation_mode && shop.vacation_message && (
            <p className="mt-4 rounded-xl border border-border bg-background px-4 py-3 text-sm text-muted">
              {shop.vacation_message}
            </p>
          )}
        </header>

        <ListingCollection
          title={`Listings from ${shop.name}`}
          items={listings.items}
          layout="grid"
          emptyMessage="This seller has no active listings yet."
        />
      </div>
    </div>
  );
}
