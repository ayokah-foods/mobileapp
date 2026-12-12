"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Heart, Share2, ShoppingBag, Trash2 } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { QuantityStepper } from "@/components/common/QuantityStepper";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { FrequentlyBoughtTogetherListings } from "@/components/item/FrequentlyBoughtTogetherListings";
import { RecentlyViewedListings } from "@/components/item/RecentlyViewedListings";
import {
  useMarketplaceCommerce,
  type SharedCartEntry,
} from "@/hooks/useMarketplaceCommerce";
import {
  buildSharedCartUrl,
  decodeSharedCart,
} from "@/lib/sharedCart";
import type { CartLine, SelectedAttributes } from "@/services/commerce";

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

function getAttributeOptions(
  listing: CartLine["listing"],
): { key: string; label: string; options: string[] }[] {
  if (!listing) return [];
  const optionsByKey = new Map<string, Set<string>>();
  for (const variant of listing.variant_prices ?? []) {
    for (const [key, value] of Object.entries(variant.attributes)) {
      const options = optionsByKey.get(key) ?? new Set<string>();
      options.add(value);
      optionsByKey.set(key, options);
    }
  }
  if (!optionsByKey.size && listing.attributes) {
    for (const [key, value] of Object.entries(listing.attributes)) {
      if (!Array.isArray(value)) continue;
      const options = value
        .filter(
          (option): option is string | number =>
            typeof option === "string" || typeof option === "number",
        )
        .map(String);
      if (options.length) optionsByKey.set(key, new Set(options));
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

export default function CartPage() {
  const router = useRouter();
  const {
    cartItems,
    cartReady,
    cartError,
    isAuthenticated,
    removeCartItem,
    toggleWishlist,
    updateCartQuantity,
    updateCartAttributes,
    importSharedCart,
    wishlistIds,
  } = useMarketplaceCommerce();
  const sharedCartImportedRef = useRef(false);

  const cartCurrency =
    cartItems.find((item) => item.listing?.display_currency)?.listing
      ?.display_currency ?? "GBP";
  const cartSubtotal = cartItems.reduce(
    (total, item) =>
      total +
      (item.listing?.display_unit_price ?? item.listing?.unit_price ?? 0) *
        item.quantity,
    0,
  );
  const handleCheckout = () => router.push("/checkout");

  useEffect(() => {
    if (
      !cartReady ||
      sharedCartImportedRef.current ||
      typeof window === "undefined"
    ) {
      return;
    }

    const encodedCart = new URL(window.location.href).searchParams.get("shared");
    if (!encodedCart) return;
    sharedCartImportedRef.current = true;

    try {
      const entries: SharedCartEntry[] = decodeSharedCart(encodedCart).map(
        (item) => ({
          slug: item.slug,
          quantity: item.quantity,
          selectedAttributes: item.selectedAttributes,
        }),
      );

      if (entries.length === 0) throw new Error("Invalid cart");

      void importSharedCart(entries).then((result) => {
        const url = new URL(window.location.href);
        url.searchParams.delete("shared");
        window.history.replaceState({}, "", `${url.pathname}${url.search}`);
        if (result.imported > 0) {
          toast.success(
            result.unavailable > 0
              ? `Shared cart loaded. ${result.unavailable} unavailable item${result.unavailable === 1 ? "" : "s"} skipped.`
              : "Shared cart loaded. Ready for checkout.",
          );
        } else {
          toast.error("The shared items are no longer available.");
        }
      });
    } catch {
      toast.error("This shared cart link is invalid.");
    }
  }, [cartReady, importSharedCart]);

  const handleWishlist = async (item: CartLine) => {
    if (!isAuthenticated) {
      toast.error("Sign in to save items to your wishlist.");
      router.push("/login");
      return;
    }

    try {
      await toggleWishlist(item.listing_id);
      toast.success(
        wishlistIds.has(item.listing_id)
          ? "Removed from wishlist."
          : "Added to wishlist.",
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Wishlist update failed.",
      );
    }
  };

  const handleShareCart = async () => {
    if (cartItems.length === 0) {
      toast.error("Add items to your cart before sharing.");
      return;
    }

    if (cartItems.some((item) => !item.listing?.slug)) {
      toast.error("Some items are unavailable and cannot be shared.");
      return;
    }

    const frontendDomain = Capacitor.isNativePlatform()
      ? "https://ayokah.co.uk"
      : window.location.origin.replace(/\/+$/, "");
    const sharedCartUrl = buildSharedCartUrl(frontendDomain, cartItems);
    const itemSummary = cartItems
      .map((item) => {
        const title = item.listing?.title?.trim() || "Listing unavailable";
        const attributes = Object.entries(item.selected_attributes)
          .map(([key, value]) => `${key}: ${value}`)
          .join(", ");
        return `• ${title} × ${item.quantity}${attributes ? ` (${attributes})` : ""}`;
      });
    const text =
      `Hi there, these are my cart ${cartItems.length > 1 ? "items" : "item"}:\n${itemSummary.join("\n")}` +
      `\n\n${sharedCartUrl}\n\nThank you for shopping on Ayokah with me`;

    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: "Share cart",
          text,
          url: sharedCartUrl,
          dialogTitle: "Share cart",
        });
      } else if (navigator.share) {
        await navigator.share({
          title: "Share my Àyòkáh cart",
          text,
          url: sharedCartUrl,
        });
      } else {
        await navigator.clipboard.writeText(text);
        toast.success("Cart link copied.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Could not share the cart.");
    }
  };

  if (!cartReady) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted">
        Loading your cart…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-7 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ShoppingBag className="text-primary" size={25} aria-hidden="true" />
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
              Your cart
            </h1>
            <p className="mt-1 text-sm text-muted">
              {cartItems.reduce((total, item) => total + item.quantity, 0)} items
            </p>
          </div>
        </div>
      </div>

      {cartError && (
        <p
          role="status"
          className="mb-5 rounded-xl border border-tertiary/30 bg-tertiary/5 px-4 py-3 text-sm text-tertiary"
        >
          {cartError} Your cart remains saved on this device.
        </p>
      )}

      {cartItems.length === 0 ? (
        <div className="rounded-3xl border border-border bg-surface px-6 py-14 text-center">
          <ShoppingBag
            size={40}
            className="mx-auto text-muted"
            aria-hidden="true"
          />
          <h2 className="mt-4 font-heading text-xl font-bold text-foreground">
            Your cart is empty
          </h2>
          <p className="mt-2 text-sm text-muted">
            Add something you love and it will be waiting here.
          </p>
          <Button
            type="button"
            className="mt-6"
            onClick={() => router.push("/items")}
          >
            Browse listings
          </Button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-3xl border border-border bg-background shadow-sm">
          <ul className="divide-y divide-border">
            {cartItems.map((item) => {
              const listing = item.listing;
              const isWishlisted = wishlistIds.has(item.listing_id);
              const maximum =
                listing?.type === "service"
                  ? 1
                  : (listing?.stock_quantity ?? 0);
              const attributeOptions = getAttributeOptions(listing);
              const updateAttribute = (key: string, value: string) => {
                const nextAttributes: SelectedAttributes = {
                  ...item.selected_attributes,
                };
                if (value) nextAttributes[key] = value;
                else delete nextAttributes[key];
                if (
                  !updateCartAttributes(
                    item.listing_id,
                    item.selected_attributes,
                    nextAttributes,
                  )
                ) {
                  toast.error(
                    "That variation is unavailable or exceeds stock.",
                  );
                }
              };
              return (
                <li
                  key={`${item.listing_id}:${JSON.stringify(item.selected_attributes)}`}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      href={listing ? `/item/${listing.slug}` : "/items"}
                      className="flex min-w-0 items-center gap-4"
                    >
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
                        {listing?.images[0]?.url && (
                          <Image
                            src={listing.images[0].url}
                            alt={listing.title}
                            fill
                            sizes="80px"
                            unoptimized
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="line-clamp-2 font-semibold text-foreground">
                          {listing?.title ?? "Listing unavailable"}
                        </h3>
                        <p className="mt-2 text-sm font-semibold text-primary">
                          {formatCurrency(
                            listing?.display_unit_price ??
                              listing?.unit_price ??
                              0,
                            listing?.display_currency ?? cartCurrency,
                          )}
                        </p>
                      </div>
                    </Link>
                    {attributeOptions.length > 0 && (
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {attributeOptions.map((attribute) => (
                          <SelectDropdown
                            key={attribute.key}
                            label={attribute.label}
                            aria-label={`${attribute.label} for ${listing?.title ?? "cart item"}`}
                            value={
                              item.selected_attributes[attribute.key] ?? ""
                            }
                            options={[
                              {
                                value: "",
                                label: `Choose ${attribute.label.toLowerCase()}`,
                              },
                              ...attribute.options.map((option) => ({
                                value: option,
                                label: option,
                              })),
                            ]}
                            searchable={false}
                            onChange={(event) =>
                              updateAttribute(
                                attribute.key,
                                event.target.value,
                              )
                            }
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <QuantityStepper
                      value={item.quantity}
                      max={maximum}
                      disabled={maximum < 1}
                      itemLabel={listing?.title ?? "cart item"}
                      onChange={(quantity) => {
                        if (
                          !updateCartQuantity(
                            item.listing_id,
                            item.selected_attributes,
                            quantity,
                          )
                        ) {
                          toast.error(
                            "That quantity exceeds available stock.",
                          );
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label={`${isWishlisted ? "Remove" : "Add"} ${listing?.title ?? "item"} ${isWishlisted ? "from" : "to"} wishlist`}
                      aria-pressed={isWishlisted}
                      onClick={() => void handleWishlist(item)}
                      title={
                        isWishlisted
                          ? "Remove from wishlist"
                          : "Add to wishlist"
                      }
                      className={`h-11 min-h-11 w-11 border border-border px-0 shadow-sm ${
                        isWishlisted
                          ? "bg-primary/10 text-primary hover:bg-primary/15"
                          : "bg-surface text-primary hover:bg-primary/10"
                      }`}
                    >
                      <Heart
                        size={19}
                        strokeWidth={2.25}
                        fill={isWishlisted ? "currentColor" : "none"}
                        aria-hidden="true"
                        className="size-4.5 shrink-0"
                      />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label={`Remove ${listing?.title ?? "item"} from cart`}
                      onClick={() =>
                        removeCartItem(
                          item.listing_id,
                          item.selected_attributes,
                        )
                      }
                      className="h-11 min-h-11 w-11 border border-border bg-surface px-0 text-tertiary shadow-sm hover:bg-tertiary/10 hover:text-tertiary"
                    >
                      <Trash2
                        size={19}
                        strokeWidth={2.25}
                        aria-hidden="true"
                        className="size-4.5 shrink-0"
                      />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col gap-4 bg-surface px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-sm text-muted">
              Subtotal{" "}
              <span className="ml-2 font-heading text-lg font-bold text-foreground">
                {formatCurrency(cartSubtotal, cartCurrency)}
              </span>
              <span className="mt-1 block text-xs">
                Shipping is calculated at checkout.
              </span>
            </p>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
              <Button
                type="button"
                onClick={handleCheckout}
                className="w-full whitespace-nowrap px-3 text-sm font-bold sm:w-auto sm:px-4"
              >
                Checkout all items
                <ArrowRight size={17} aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => void handleShareCart()}
                className="w-full whitespace-nowrap border border-border bg-background px-3 text-sm font-bold text-primary sm:w-auto sm:px-4"
                aria-label="Share Cart to Pay"
              >
                <Share2 size={17} aria-hidden="true" />
                Share Cart to Pay
              </Button>
            </div>
          </div>
        </section>
      )}
      <RecentlyViewedListings
        excludeListingIds={cartItems.map((item) => item.listing_id)}
        categorySlugs={cartItems.map((item) => item.listing?.category?.slug)}
      />
      <FrequentlyBoughtTogetherListings
        listingIds={cartItems.map((item) => item.listing_id)}
      />
    </div>
  );
}
