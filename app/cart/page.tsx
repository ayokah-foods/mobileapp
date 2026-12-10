"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Heart, ShoppingBag, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { QuantityStepper } from "@/components/common/QuantityStepper";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { FrequentlyBoughtTogetherListings } from "@/components/item/FrequentlyBoughtTogetherListings";
import { RecentlyViewedListings } from "@/components/item/RecentlyViewedListings";
import { useMarketplaceCommerce } from "@/hooks/useMarketplaceCommerce";
import type { CartLine, SelectedAttributes } from "@/services/commerce";

interface CartGroup {
  key: string;
  sellerSlug: string;
  sellerName: string;
  currency: string;
  items: CartLine[];
  subtotal: number;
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
    wishlistIds,
  } = useMarketplaceCommerce();

  const groups = useMemo(() => {
    const grouped = new Map<string, CartGroup>();
    for (const item of cartItems) {
      const sellerSlug = item.listing?.shop?.slug ?? "";
      const sellerName = item.listing?.shop?.name ?? "Seller";
      const currency = item.listing?.display_currency ?? "GBP";
      const key = `${sellerSlug}:${currency}`;
      const group = grouped.get(key) ?? {
        key,
        sellerSlug,
        sellerName,
        currency,
        items: [],
        subtotal: 0,
      };
      group.items.push(item);
      group.subtotal +=
        (item.listing?.display_unit_price ?? item.listing?.unit_price ?? 0) *
        item.quantity;
      grouped.set(key, group);
    }
    return [...grouped.values()];
  }, [cartItems]);

  const handleCheckout = (group: CartGroup) => {
    if (!group.sellerSlug) {
      toast.error("Seller details are unavailable. Please refresh your cart.");
      return;
    }
    const params = new URLSearchParams({
      shop: group.sellerSlug,
      currency: group.currency,
    });
    router.push(`/checkout?${params.toString()}`);
  };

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

  if (!cartReady) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted">
        Loading your cart…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-7 flex items-center gap-3">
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

      {cartError && (
        <p
          role="status"
          className="mb-5 rounded-xl border border-tertiary/30 bg-tertiary/5 px-4 py-3 text-sm text-tertiary"
        >
          {cartError} Your cart remains saved on this device.
        </p>
      )}

      {groups.length === 0 ? (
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
        <div className="space-y-7">
          {groups.map((group) => (
            <section
              key={group.key}
              className="overflow-hidden rounded-3xl border border-border bg-background shadow-sm"
            >
              <div className="border-b border-border px-4 py-4 sm:px-6">
                <h2 className="font-heading text-lg font-bold text-foreground">
                  {group.sellerName}
                </h2>
              </div>
              <ul className="divide-y divide-border">
                {group.items.map((item) => {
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
                                listing?.display_currency ?? group.currency,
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
                    {formatCurrency(group.subtotal, group.currency)}
                  </span>
                  <span className="mt-1 block text-xs">
                    Shipping is calculated at checkout.
                  </span>
                </p>
                <Button
                  type="button"
                  onClick={() => void handleCheckout(group)}
                  className="font-bold"
                >
                  Checkout these items
                  <ArrowRight size={17} aria-hidden="true" />
                </Button>
              </div>
            </section>
          ))}
        </div>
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
