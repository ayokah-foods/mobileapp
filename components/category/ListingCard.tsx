import Image from "next/image";
import Link from "next/link";
import { PackageSearch, Play } from "lucide-react";
import type { CategoryListing, HomepageListing } from "@/services/listings";
import {
  cloudinaryResponsiveSrcSet,
  cloudinaryThumbnail,
} from "@/lib/imageUrl";

const LISTING_IMAGE_WIDTHS = [320, 384, 448, 640] as const;
const LISTING_IMAGE_SIZES =
  "(min-width: 1024px) 224px, (min-width: 640px) 192px, 160px";

function formatCurrency(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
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

export function ListingCard({
  listing,
  className = "bg-background",
  loading = "lazy",
}: {
  listing: CategoryListing | HomepageListing;
  className?: string;
  loading?: "eager" | "lazy";
}) {
  const sourceImage =
    listing.images.find((item) => item.is_primary)?.url ??
    listing.images[0]?.url;
  const image = cloudinaryThumbnail(sourceImage, 480);
  const imageSrcSet = cloudinaryResponsiveSrcSet(
    sourceImage,
    LISTING_IMAGE_WIDTHS,
  );
  const price = listing.display_sales_price ?? listing.display_regular_price;
  const discountPercent =
    listing.display_sales_price !== null && listing.display_regular_price > 0
      ? Math.round(
          ((listing.display_regular_price - listing.display_sales_price) /
            listing.display_regular_price) *
            100,
        )
      : 0;
  const savedAmount =
    listing.display_sales_price !== null
      ? listing.display_regular_price - listing.display_sales_price
      : 0;

  return (
    <article
      className={`flex h-full flex-col overflow-hidden rounded-2xl border border-border shadow-sm ${className}`}
    >
      <div className="relative aspect-square shrink-0 overflow-hidden bg-surface sm:aspect-4/3">
        <Link
          href={`/item/${encodeURIComponent(listing.slug)}`}
          aria-label={`View now: ${listing.title}`}
          className="group absolute inset-0"
        >
          {image ? (
            <picture className="absolute inset-0">
              {imageSrcSet && (
                <source srcSet={imageSrcSet} sizes={LISTING_IMAGE_SIZES} />
              )}
              <Image
                src={image}
                alt={listing.title}
                fill
                sizes={LISTING_IMAGE_SIZES}
                unoptimized
                loading={loading}
                fetchPriority={loading === "lazy" ? "low" : "auto"}
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </picture>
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
          <span className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 translate-y-2 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 group-active:translate-y-0 group-active:opacity-100">
            View now
          </span>
        </Link>
        {listing.video_url && (
          <a
            href={listing.video_url}
            rel="noreferrer"
            aria-label={`Watch video for ${listing.title}`}
            title="Watch listing video"
            className="absolute bottom-2 right-2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background/90 text-primary shadow-sm transition-colors hover:bg-background"
          >
            <Play size={17} fill="currentColor" aria-hidden="true" />
          </a>
        )}
      </div>
      <div className="flex flex-1 flex-col px-3 py-2 sm:px-3.5">
        <Link
          href={`/item/${encodeURIComponent(listing.slug)}`}
          className="flex flex-1 flex-col rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <h3 className="line-clamp-1 min-h-5 text-sm font-semibold leading-5 text-foreground sm:line-clamp-2 sm:min-h-10">
            {listing.title}
          </h3>
          <div className="mt-auto pt-1.5">
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <p className="font-bold text-primary-text">
                {formatCurrency(price, listing.display_currency)}
              </p>
              {savedAmount > 0 && (
                <span className="text-xs text-muted line-through">
                  {formatCurrency(
                    listing.display_regular_price,
                    listing.display_currency,
                  )}
                </span>
              )}
            </div>
            {savedAmount > 0 && (
              <span className="mt-1 inline-block rounded-full bg-tertiary/10 px-2 py-0.5 text-xs font-semibold text-tertiary">
                You save{" "}
                {formatCurrency(savedAmount, listing.display_currency)}
              </span>
            )}
          </div>
        </Link>
      </div>
    </article>
  );
}
