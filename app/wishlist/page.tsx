"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useMarketplaceCommerce } from "@/hooks/useMarketplaceCommerce";

function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(amount);
  } catch (error) {
    if (error instanceof RangeError) return `${currency} ${amount.toFixed(2)}`;
    throw error;
  }
}

export default function WishlistPage() {
  const {
    isAuthenticated,
    wishlistCount,
    wishlistItems,
    wishlistReady,
    toggleWishlist,
  } = useMarketplaceCommerce();

  const handleRemove = async (listingId: number) => {
    try {
      await toggleWishlist(listingId);
      toast.success("Removed from wishlist.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update wishlist.",
      );
    }
  };

  if (!wishlistReady) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted">
        Loading your wishlist…
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Heart size={40} className="mx-auto text-primary" aria-hidden="true" />
        <h1 className="mt-4 font-heading text-2xl font-bold text-foreground">
          Sign in to view your wishlist
        </h1>
        <p className="mt-2 text-sm text-muted">
          Your saved items are linked to your Àyòkáh account.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-7 flex items-center gap-3">
        <Heart className="text-primary" size={25} aria-hidden="true" />
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
            Your wishlist
          </h1>
          <p className="mt-1 text-sm text-muted">
            {wishlistCount} saved items
          </p>
        </div>
      </div>

      {wishlistItems.length === 0 ? (
        <div className="rounded-3xl border border-border bg-surface px-6 py-14 text-center">
          <ShoppingBag
            size={40}
            className="mx-auto text-muted"
            aria-hidden="true"
          />
          <h2 className="mt-4 font-heading text-xl font-bold text-foreground">
            Nothing saved yet
          </h2>
          <p className="mt-2 text-sm text-muted">
            Tap the heart on a listing to keep it here.
          </p>
          <Link
            href="/items"
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            Browse listings
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-background">
          {wishlistItems.map((item) => {
            const listing = item.listing;
            if (!listing) return null;
            const image = listing.images?.[0]?.url;
            const price =
              listing.display_sales_price ??
              listing.display_regular_price ??
              listing.sales_price ??
              listing.regular_price;
            return (
              <li
                key={item.id}
                className="flex items-center gap-4 p-4 sm:px-6"
              >
                <Link
                  href={`/item/${listing.slug}`}
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface"
                >
                  {image && (
                    <Image
                      src={image}
                      alt={listing.title}
                      fill
                      sizes="80px"
                      unoptimized
                      className="object-cover"
                    />
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/item/${listing.slug}`}
                    className="line-clamp-2 font-semibold text-foreground hover:text-primary"
                  >
                    {listing.title}
                  </Link>
                  {listing.shop?.name && (
                    <p className="mt-1 truncate text-xs text-muted">
                      Sold by {listing.shop.name}
                    </p>
                  )}
                  <p className="mt-2 text-sm font-bold text-primary">
                    {formatCurrency(
                      price,
                      listing.display_currency ?? listing.currency ?? "GBP",
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${listing.title} from wishlist`}
                  onClick={() => void handleRemove(item.listing_id)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-tertiary/10 hover:text-tertiary"
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
