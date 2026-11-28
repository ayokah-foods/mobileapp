"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import toast from "react-hot-toast";
import { useMarketplaceCommerce } from "@/hooks/useMarketplaceCommerce";
import type {
  PublicListingDetail,
} from "@/services/listings";
import type { SelectedAttributes } from "@/services/commerce";

interface ListingPurchaseActionsProps {
  listing: PublicListingDetail;
}

function getVariantOptions(
  listing: PublicListingDetail,
): { key: string; label: string; options: string[] }[] {
  const optionsByKey = new Map<string, Set<string>>();

  if (listing.variant_prices?.length) {
    for (const variant of listing.variant_prices) {
      for (const [key, value] of Object.entries(variant.attributes)) {
        const options = optionsByKey.get(key) ?? new Set<string>();
        options.add(value);
        optionsByKey.set(key, options);
      }
    }
  } else if (listing.attributes && typeof listing.attributes === "object") {
    for (const [key, value] of Object.entries(listing.attributes)) {
      if (!Array.isArray(value)) continue;
      const options = value.filter(
        (option): option is string | number => typeof option === "string" || typeof option === "number",
      );
      if (options.length) {
        optionsByKey.set(key, new Set(options.map(String)));
      }
    }
  }

  return [...optionsByKey.entries()].map(([key, options]) => ({
    key,
    label: key
      .replace(/[_-]+/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    options: [...options],
  }));
}

function attributesMatch(
  left: SelectedAttributes,
  right: SelectedAttributes,
): boolean {
  const leftEntries = Object.entries(left).sort(([a], [b]) => a.localeCompare(b));
  const rightEntries = Object.entries(right).sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(leftEntries) === JSON.stringify(rightEntries);
}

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

export function ListingPurchaseActions({
  listing,
}: ListingPurchaseActionsProps) {
  const router = useRouter();
  const {
    addToCart,
    cartReady,
    isAuthenticated,
    toggleWishlist,
    wishlistIds,
  } = useMarketplaceCommerce();
  const variants = useMemo(() => getVariantOptions(listing), [listing]);
  const [quantity, setQuantity] = useState(1);
  const [selectedAttributes, setSelectedAttributes] =
    useState<SelectedAttributes>({});
  const maxQuantity =
    listing.type === "service" ? 1 : Math.max(0, listing.stock_quantity);
  const selectedVariant = listing.variant_prices?.find((variant) =>
    attributesMatch(variant.attributes, selectedAttributes),
  );
  const requiresVariation = Boolean(listing.variant_prices?.length);
  const canPurchase =
    (listing.type === "service" || listing.stock_quantity > 0) &&
    (!requiresVariation || Boolean(selectedVariant));
  const isWishlisted = wishlistIds.has(listing.id);
  const displayedVariantPrice = selectedVariant
    ? selectedVariant.price *
      (listing.conversion_applied ? listing.conversion_rate ?? 1 : 1)
    : null;

  const showCartToast = () => {
    toast.custom(
      (toastMessage) => (
        <div
          role="status"
          className="flex items-center gap-4 rounded-2xl border border-border bg-background px-4 py-3 shadow-lg"
        >
          <span className="text-sm font-medium text-foreground">
            Added to your cart.
          </span>
          <Link
            href="/cart"
            onClick={() => toast.dismiss(toastMessage.id)}
            className="shrink-0 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground"
          >
            View cart
          </Link>
        </div>
      ),
      { duration: 8000 },
    );
  };

  const handleAddToCart = () => {
    const result = addToCart(listing, quantity, selectedAttributes);
    if (!result.added) {
      toast.error(
        result.reason === "stock"
          ? "That quantity exceeds the available stock."
          : "Choose an available variation first.",
      );
      return;
    }
    showCartToast();
  };

  const handleBuyNow = () => {
    if (!canPurchase) {
      toast.error(
        requiresVariation
          ? "Choose an available variation first."
          : "This item is currently out of stock.",
      );
      return;
    }
    const params = new URLSearchParams({
      slug: listing.slug,
      quantity: String(quantity),
    });
    if (Object.keys(selectedAttributes).length) {
      params.set("attributes", JSON.stringify(selectedAttributes));
    }
    router.push(`/checkout?${params.toString()}`);
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      toast.error("Sign in to save items to your wishlist.");
      router.push("/login");
      return;
    }
    try {
      await toggleWishlist(listing.id);
      toast.success(
        isWishlisted ? "Removed from wishlist." : "Added to wishlist.",
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Wishlist update failed.",
      );
    }
  };

  const updateQuantity = (nextQuantity: number) => {
    setQuantity(Math.max(1, Math.min(maxQuantity || 1, nextQuantity)));
  };

  return (
    <div className="mt-6 space-y-5 border-t border-border pt-5">
      {variants.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {variants.map((variant) => (
            <label
              key={variant.key}
              className="block text-sm font-semibold text-foreground"
            >
              {variant.label}
              <select
                value={selectedAttributes[variant.key] ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  setSelectedAttributes((current) => {
                    if (value) return { ...current, [variant.key]: value };
                    const next = { ...current };
                    delete next[variant.key];
                    return next;
                  });
                }}
                className="mt-2 min-h-12 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal text-foreground focus:border-primary focus:outline-none"
              >
                <option value="">Choose {variant.label.toLowerCase()}</option>
                {variant.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {displayedVariantPrice !== null && (
            <p className="text-sm text-muted sm:col-span-2">
              Selected variation:{" "}
              <span className="font-semibold text-foreground">
                {formatCurrency(displayedVariantPrice, listing.display_currency)}
              </span>
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="mb-2 block text-sm font-semibold text-foreground">
            Quantity
          </span>
          <div className="inline-flex h-12 items-center rounded-xl border border-border">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={quantity <= 1 || listing.type === "service"}
              onClick={() => updateQuantity(quantity - 1)}
              className="flex h-11 w-11 items-center justify-center rounded-l-xl text-foreground transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus size={17} aria-hidden="true" />
            </button>
            <input
              aria-label="Quantity"
              type="number"
              min={1}
              max={maxQuantity}
              value={quantity}
              disabled={listing.type === "service" || maxQuantity === 0}
              onChange={(event) => updateQuantity(Number(event.target.value))}
              className="h-11 w-14 border-x border-border bg-background text-center text-sm font-semibold text-foreground outline-none disabled:opacity-60"
            />
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={
                quantity >= maxQuantity || listing.type === "service"
              }
              onClick={() => updateQuantity(quantity + 1)}
              className="flex h-11 w-11 items-center justify-center rounded-r-xl text-foreground transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={17} aria-hidden="true" />
            </button>
          </div>
        </div>

        <button
          type="button"
          aria-pressed={isWishlisted}
          onClick={() => void handleWishlist()}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          <Heart
            size={18}
            fill={isWishlisted ? "currentColor" : "none"}
            aria-hidden="true"
          />
          {isWishlisted ? "Wishlisted" : "Wishlist"}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={!cartReady || !canPurchase}
          onClick={handleAddToCart}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-primary px-4 text-sm font-bold text-primary transition-colors hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShoppingCart size={18} aria-hidden="true" />
          Add to cart
        </button>
        <button
          type="button"
          disabled={!cartReady || !canPurchase}
          onClick={handleBuyNow}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Zap size={18} aria-hidden="true" />
          Buy now
        </button>
      </div>
      {listing.type !== "service" && maxQuantity === 0 && (
        <p role="status" className="text-sm font-medium text-tertiary">
          This item is currently out of stock.
        </p>
      )}
    </div>
  );
}
