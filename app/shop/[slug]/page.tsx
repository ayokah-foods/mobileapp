import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { isAxiosError } from "axios";
import { ArrowRight, BadgeCheck, MapPin, Store } from "lucide-react";
import { cache } from "react";
import { ListingCollection } from "@/components/item/ListingCollection";
import { fetchPublicListingsByShopSlug } from "@/services/listings";
import {
  fetchPublicShopBySlug,
  type PublicShop,
} from "@/services/shops";
import {
  truncateMetadataText,
  truncatePageTitle,
} from "@/lib/seoMetadata";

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
    const title = truncatePageTitle(shop.name);
    const description = truncateMetadataText(
      `${shop.name}. ${
        shop.headline?.trim() ||
        shop.description?.trim() ||
        `Explore products and services from ${shop.name} on Àyòkáh.`
      }`,
      155,
    );
    const url = `${SITE_URL}/shop/${encodeURIComponent(shop.slug)}`;
    const image = shop.banner_url ?? "/twitter_bg.png";

    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: {
        type: "website",
        url,
        title,
        description,
        images: [{ url: image, alt: shop.name }],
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

        <header className="mb-6 overflow-hidden rounded-3xl border border-border bg-surface shadow-sm">
          <div className="relative h-40 overflow-hidden bg-linear-to-br from-secondary via-secondary to-primary/40 sm:h-56 lg:h-64">
            {shop.banner_url && (
              <Image
                src={shop.banner_url}
                alt=""
                fill
                sizes="(max-width: 640px) 100vw, 1200px"
                unoptimized
                className="object-cover"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-t from-secondary/40 via-transparent to-transparent"
            />
          </div>
          <div className="px-4 pb-5 sm:px-7 sm:pb-7">
            <div className="-mt-10 flex flex-col gap-3 sm:-mt-12 sm:flex-row sm:items-end sm:gap-5">
              <div className="relative z-10 grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-surface bg-background text-primary shadow-md sm:size-24">
                {shop.logo_url ? (
                  <Image
                    src={shop.logo_url}
                    alt={`${shop.name} logo`}
                    fill
                    sizes="(max-width: 640px) 5rem, 6rem"
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <Store size={34} aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1 sm:pb-2">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <h1 className="wrap-break-word font-heading text-2xl font-bold leading-tight text-foreground sm:text-3xl">
                    {shop.name}
                  </h1>
                  {shop.is_verified && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      <BadgeCheck size={15} aria-hidden="true" />
                      Verified seller
                    </span>
                  )}
                </div>
                {shop.headline && (
                  <p className="mt-1 text-sm leading-6 text-muted">
                    {shop.headline}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-4 border-t border-border pt-4">
              <p className="inline-flex items-start gap-2 text-sm font-medium text-foreground">
                <MapPin
                  size={17}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <span>
                  <span className="text-muted">Location: </span>
                  {location || "Not provided"}
                </span>
              </p>
              {shop.description && (
                <div className="mt-4 max-w-4xl">
                  <h2 className="font-heading text-base font-semibold text-foreground">
                    About {shop.name}
                  </h2>
                  <p className="mt-1 whitespace-pre-line text-sm leading-7 text-muted">
                    {shop.description}
                  </p>
                </div>
              )}
              {shop.vacation_mode && shop.vacation_message && (
                <p className="mt-4 rounded-xl border border-border bg-background px-4 py-3 text-sm text-muted">
                  {shop.vacation_message}
                </p>
              )}
            </div>
          </div>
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
