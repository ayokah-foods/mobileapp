"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Heart,
  ShoppingCart,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { useMarketplaceCommerce } from "@/hooks/useMarketplaceCommerce";
import type { PublicListingDetail } from "@/services/listings";
import type { SelectedAttributes } from "@/services/commerce";
import { QuantityStepper } from "@/components/common/QuantityStepper";
import { SelectDropdown } from "@/components/common/SelectDropdown";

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
        (option): option is string | number =>
          typeof option === "string" || typeof option === "number",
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
  const leftEntries = Object.entries(left).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  const rightEntries = Object.entries(right).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return JSON.stringify(leftEntries) === JSON.stringify(rightEntries);
}

function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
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
  const { addToCart, cartReady } = useMarketplaceCommerce();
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
  const displayedVariantPrice = selectedVariant
    ? selectedVariant.price *
      (listing.conversion_applied ? (listing.conversion_rate ?? 1) : 1)
    : null;
  const displayedUnitPrice =
    displayedVariantPrice ??
    listing.display_sales_price ??
    listing.display_regular_price;
  const selectedVariationCount = variants.filter(
    (variant) => selectedAttributes[variant.key],
  ).length;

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
      currency: listing.display_currency,
    });
    if (Object.keys(selectedAttributes).length) {
      params.set("attributes", JSON.stringify(selectedAttributes));
    }
    router.push(`/checkout?${params.toString()}`);
  };

  const updateQuantity = (nextQuantity: number) => {
    setQuantity(Math.max(1, Math.min(maxQuantity || 1, nextQuantity)));
  };

  return (
    <div className="mt-6 space-y-4 border-t border-border pt-5 sm:space-y-5">
      {variants.length > 0 && (
        <section className="rounded-2xl border border-border bg-surface/60 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <SlidersHorizontal size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  Customize your item
                </h2>
                <p className="mt-1 text-xs leading-5 text-muted">
                  Choose your preferred options before adding to cart.
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-semibold text-muted">
              {selectedVariationCount}/{variants.length}
            </span>
          </div>

          {selectedVariationCount > 0 && (
            <div className="mt-3 flex justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setSelectedAttributes({})}
                className="min-h-9 px-2 text-xs text-muted hover:text-primary"
              >
                Reset selections
              </Button>
            </div>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {variants.map((variant) => (
              <SelectDropdown
                key={variant.key}
                label={variant.label}
                aria-label={`Choose ${variant.label.toLowerCase()}`}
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
                placeholder={`Choose ${variant.label.toLowerCase()}`}
                options={variant.options.map((option) => ({
                  value: option,
                  label: option,
                }))}
                searchable={false}
                className="bg-background shadow-sm"
              />
            ))}
          </div>

          <div
            className={`mt-4 flex items-center gap-3 rounded-xl border px-3.5 py-3 ${
              selectedVariant
                ? "border-primary/25 bg-primary/5"
                : "border-border bg-background"
            }`}
            aria-live="polite"
          >
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
                selectedVariant
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface text-muted"
              }`}
            >
              <Check size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-muted">
                {selectedVariant
                  ? "Variation selected"
                  : "Complete your selection"}
              </p>
              <p className="mt-0.5 font-heading text-lg font-bold text-foreground">
                {formatCurrency(displayedUnitPrice, listing.display_currency)}
                <span className="ml-1 font-sans text-xs font-normal text-muted">
                  each
                </span>
              </p>
            </div>
          </div>
        </section>
      )}

      <div className="flex items-end justify-between gap-3 rounded-2xl border border-border bg-background p-4">
        <div>
          <span className="mb-2 block text-sm font-semibold text-foreground">
            Quantity
          </span>
          <QuantityStepper
            value={quantity}
            max={Math.max(1, maxQuantity)}
            disabled={listing.type === "service" || maxQuantity === 0}
            itemLabel={listing.title}
            onChange={updateQuantity}
          />
        </div>

        <ListingWishlistButton listingId={listing.id} />
      </div>

      <div className="grid gap-3 rounded-2xl bg-surface/70 p-3 sm:grid-cols-2 sm:p-0 sm:bg-transparent">
        <Button
          type="button"
          fullWidth
          disabled={!cartReady || !canPurchase}
          onClick={handleBuyNow}
          className="min-h-13 font-bold"
        >
          <Zap size={18} aria-hidden="true" />
          Buy now
        </Button>
        <Button
          type="button"
          variant="outline"
          fullWidth
          disabled={!cartReady || !canPurchase}
          onClick={handleAddToCart}
          className="min-h-13 border-primary text-primary hover:bg-primary/5"
        >
          <ShoppingCart size={18} aria-hidden="true" />
          Add to cart
        </Button>
      </div>
      {requiresVariation && !selectedVariant && (
        <p className="text-center text-xs text-muted">
          Select all options to continue.
        </p>
      )}
      {listing.type !== "service" && maxQuantity === 0 && (
        <p role="status" className="text-sm font-medium text-tertiary">
          This item is currently out of stock.
        </p>
      )}
    </div>
  );
}

export function ListingWishlistButton({ listingId }: { listingId: number }) {
  const router = useRouter();
  const { isAuthenticated, toggleWishlist, wishlistIds } =
    useMarketplaceCommerce();
  const isWishlisted = wishlistIds.has(listingId);

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      toast.error("Sign in to save items to your wishlist.");
      router.push("/login");
      return;
    }
    try {
      await toggleWishlist(listingId);
      toast.success(
        isWishlisted ? "Removed from wishlist." : "Added to wishlist.",
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Wishlist update failed.",
      );
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={isWishlisted}
      onClick={() => void handleWishlist()}
      className={
        isWishlisted
          ? "min-h-11 border-primary bg-primary/5 px-3 text-primary sm:px-4"
          : "min-h-11 px-3 text-muted hover:border-primary hover:text-primary sm:px-4"
      }
    >
      <Heart
        size={18}
        fill={isWishlisted ? "currentColor" : "none"}
        aria-hidden="true"
      />
      <span className="hidden sm:inline">
        {isWishlisted ? "Wishlisted" : "Wishlist"}
      </span>
      <span className="sm:hidden">{isWishlisted ? "Saved" : "Save"}</span>
    </Button>
  );
}
