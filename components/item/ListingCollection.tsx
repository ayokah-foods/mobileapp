import Image from "next/image";
import Link from "next/link";
import { ArrowRight, PackageSearch } from "lucide-react";
import type { CategoryListing } from "@/services/listings";

interface ListingCollectionProps {
  title: string;
  items: CategoryListing[];
  layout?: "grid" | "horizontal";
  viewMoreHref?: string;
  viewMoreLabel?: string;
  emptyMessage?: string;
  errorMessage?: string;
  isLoading?: boolean;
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

export function ListingCollection({
  title,
  items,
  layout = "horizontal",
  viewMoreHref,
  viewMoreLabel = "View more",
  emptyMessage = "No listings to show yet.",
  errorMessage,
  isLoading = false,
}: ListingCollectionProps) {
  const layoutClasses =
    layout === "horizontal"
      ? "flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:gap-4"
      : "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4";

  return (
    <section aria-label={title} className="mt-8 min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">
          {title}
        </h2>
        {viewMoreHref && (
          <Link
            href={viewMoreHref}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {viewMoreLabel}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>

      {isLoading ? (
        <p className="rounded-xl border border-border px-4 py-6 text-sm text-muted">
          Loading listings...
        </p>
      ) : errorMessage ? (
        <p
          role="status"
          className="rounded-xl border border-border px-4 py-6 text-sm text-muted"
        >
          {errorMessage}
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-border px-4 py-6 text-sm text-muted">
          {emptyMessage}
        </p>
      ) : (
        <div className={layoutClasses}>
          {items.map((listing) => {
            const image =
              listing.images.find((item) => item.is_primary)?.url ??
              listing.images[0]?.url;
            const price =
              listing.display_sales_price ?? listing.display_regular_price;
            const cardClasses =
              layout === "horizontal"
                ? "w-44 shrink-0 snap-start sm:w-56"
                : "min-w-0";

            return (
              <article
                key={listing.id}
                className={`${cardClasses} overflow-hidden rounded-2xl border border-border bg-background shadow-sm`}
              >
                <Link
                  href={`/item/${encodeURIComponent(listing.slug)}`}
                  aria-label={`View ${listing.title}`}
                  className="group relative block aspect-square overflow-hidden bg-surface"
                >
                  {image ? (
                    <Image
                      src={image}
                      alt={listing.title}
                      fill
                      sizes={
                        layout === "horizontal"
                          ? "224px"
                          : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      }
                      unoptimized
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-muted">
                      <PackageSearch size={34} aria-hidden="true" />
                    </span>
                  )}
                  {listing.type === "service" && (
                    <span className="absolute left-2 top-2 rounded-full border border-border bg-background/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-foreground">
                      Service
                    </span>
                  )}
                </Link>
                <div className="p-3 sm:p-4">
                  <Link
                    href={`/item/${encodeURIComponent(listing.slug)}`}
                    className="block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <h3 className="line-clamp-2 min-h-10 text-sm font-semibold text-foreground">
                      {listing.title}
                    </h3>
                    <p className="mt-2 font-bold text-primary">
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
    </section>
  );
}
