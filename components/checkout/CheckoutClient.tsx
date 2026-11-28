"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import {
  GooglePlaceAutocomplete,
  type GooglePlaceAddress,
} from "@/components/common/GooglePlaceAutocomplete";
import {
  ArrowLeft,
  LockKeyhole,
  PackageCheck,
  Store,
  Truck,
} from "lucide-react";
import axios from "axios";
import { useMarketplaceCommerce } from "@/hooks/useMarketplaceCommerce";
import {
  createPaymentIntent,
  initializeCheckout,
  type CheckoutInitResponse,
  type CheckoutItem,
  type FulfillmentMethod,
} from "@/services/commerce";
import {
  fetchPublicListingDetail,
  type PublicListingDetail,
} from "@/services/listings";
import { fetchPublicShopBySlug, type PublicShop } from "@/services/shops";
import { TextInput } from "@/components/common/TextInput";

interface CheckoutClientProps {
  buyNowSlug?: string;
  shopSlug?: string;
  currency?: string;
  quantity?: string;
  attributes?: string;
}

interface ShippingForm {
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  addressLine: string;
  city: string;
  state: string;
  country: string;
  countryCode: string;
  postalCode: string;
  placeId: string;
}

interface PaymentDetails {
  clientSecret: string;
  checkout: CheckoutInitResponse;
  amount: number;
  currency: string;
}

const STRIPE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";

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

function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "Checkout could not be started. Please try again.";
}

function parseAttributes(value: string | undefined): Record<string, string> | null {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return null;
    }
    const attributes: Record<string, string> = {};
    for (const [key, attribute] of Object.entries(parsed)) {
      if (typeof attribute !== "string") return null;
      attributes[key] = attribute;
    }
    return attributes;
  } catch {
    return null;
  }
}

function StripePaymentForm({
  payment,
}: {
  payment: PaymentDetails;
}) {
  const router = useRouter();
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/checkout/success?checkout_session=${payment.checkout.checkout_session_id}`,
        },
        redirect: "if_required",
      });
      if (result.error) {
        setErrorMessage(
          result.error.message ?? "Payment was not completed. Please try again.",
        );
        return;
      }
      if (result.paymentIntent?.status === "succeeded") {
        router.replace(
          `/checkout/success?checkout_session=${payment.checkout.checkout_session_id}`,
        );
        return;
      }
      setErrorMessage("Payment is still processing. Please check again shortly.");
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submitPayment} className="space-y-5">
      <PaymentElement />
      {errorMessage && (
        <p role="alert" className="text-sm font-medium text-tertiary">
          {errorMessage}
        </p>
      )}
      <button
        type="submit"
        disabled={!stripe || !elements || submitting}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
      >
        <LockKeyhole size={17} aria-hidden="true" />
        {submitting
          ? "Processing payment…"
          : `Pay ${formatCurrency(payment.amount, payment.currency)}`}
      </button>
    </form>
  );
}

function FormField({
  label,
  name,
  value,
  onChange,
  required = false,
  type = "text",
  autoComplete,
}: {
  label: string;
  name: keyof ShippingForm;
  value: string;
  onChange: (name: keyof ShippingForm, value: string) => void;
  required?: boolean;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block text-sm font-semibold text-foreground">
      {label}
      <input
        name={name}
        type={type}
        value={value}
        autoComplete={autoComplete}
        required={required}
        onChange={(event) => onChange(name, event.target.value)}
        className="mt-2 min-h-12 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal text-foreground outline-none transition-colors focus:border-primary"
      />
    </label>
  );
}

export function CheckoutClient({
  buyNowSlug,
  shopSlug,
  currency: requestedCurrency,
  quantity: requestedQuantity,
  attributes: rawAttributes,
}: CheckoutClientProps) {
  const {
    cartItems,
    cartReady,
  } = useMarketplaceCommerce();
  const [directListing, setDirectListing] = useState<PublicListingDetail | null>(
    null,
  );
  const [listingLoading, setListingLoading] = useState(Boolean(buyNowSlug));
  const [listingError, setListingError] = useState<string | null>(null);
  const [loadedShop, setLoadedShop] = useState<{
    slug: string;
    shop: PublicShop;
  } | null>(null);
  const [fulfillmentMethod, setFulfillmentMethod] = useState<
    FulfillmentMethod | ""
  >("");
  const [form, setForm] = useState<ShippingForm>({
    email: "",
    phone: "",
    firstName: "",
    lastName: "",
    addressLine: "",
    city: "",
    state: "",
    country: "",
    countryCode: "",
    postalCode: "",
    placeId: "",
  });
  const [isStarting, setIsStarting] = useState(false);
  const [payment, setPayment] = useState<PaymentDetails | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const stripePromise = useMemo(
    () => (STRIPE_PUBLISHABLE_KEY ? loadStripe(STRIPE_PUBLISHABLE_KEY) : null),
    [],
  );
  const selectedAttributes = useMemo(
    () => parseAttributes(rawAttributes),
    [rawAttributes],
  );
  const quantity = Number(requestedQuantity ?? "1");

  useEffect(() => {
    if (!buyNowSlug) return;
    let active = true;
    fetchPublicListingDetail(buyNowSlug)
      .then((listing) => {
        if (active) setDirectListing(listing);
      })
      .catch((error: unknown) => {
        if (active) setListingError(getApiErrorMessage(error));
      })
      .finally(() => {
        if (active) setListingLoading(false);
      });
    return () => {
      active = false;
    };
  }, [buyNowSlug]);

  const selectedCartItems = useMemo(() => {
    if (!shopSlug) return cartItems;
    return cartItems.filter(
      (item) =>
        item.listing?.shop?.slug === shopSlug &&
        (!requestedCurrency || item.listing.currency === requestedCurrency),
    );
  }, [cartItems, requestedCurrency, shopSlug]);

  const checkoutShopSlug =
    shopSlug ??
    directListing?.shop?.slug ??
    selectedCartItems[0]?.listing?.shop?.slug;
  const checkoutShop =
    loadedShop && loadedShop.slug === checkoutShopSlug ? loadedShop.shop : null;

  useEffect(() => {
    if (!checkoutShopSlug) return;

    let active = true;
    fetchPublicShopBySlug(checkoutShopSlug)
      .then((shop) => {
        if (active) setLoadedShop({ slug: checkoutShopSlug, shop });
      })
      .catch((error: unknown) => {
        console.error("Could not load delivery availability for this shop.", error);
      });

    return () => {
      active = false;
    };
  }, [checkoutShopSlug]);

  const checkoutLines = useMemo<CheckoutItem[]>(() => {
    if (buyNowSlug && directListing && selectedAttributes !== null) {
      return [
        {
          listing_id: directListing.id,
          quantity,
          selected_attributes: selectedAttributes,
        },
      ];
    }
    if (buyNowSlug || selectedCartItems.length === 0) return [];
    return selectedCartItems.map((item) => ({
      listing_id: item.listing_id,
      quantity: item.quantity,
      selected_attributes: item.selected_attributes,
    }));
  }, [
    buyNowSlug,
    directListing,
    quantity,
    selectedAttributes,
    selectedCartItems,
  ]);

  const cartGroups = useMemo(() => {
    const groups = new Set(
      cartItems.map(
        (item) =>
          `${item.listing?.shop?.slug ?? ""}:${item.listing?.currency ?? ""}`,
      ),
    );
    return groups;
  }, [cartItems]);

  const itemsSubtotal = checkoutLines.reduce((total, line) => {
    if (buyNowSlug && directListing) {
      const selectedAttributesKey = JSON.stringify(
        Object.entries(line.selected_attributes).sort(([a], [b]) =>
          a.localeCompare(b),
        ),
      );
      const variant = directListing.variant_prices?.find(
        (candidate) =>
          JSON.stringify(
            Object.entries(candidate.attributes).sort(([a], [b]) =>
              a.localeCompare(b),
            ),
          ) === selectedAttributesKey,
      );
      const price = variant
        ? variant.price *
          (directListing.conversion_applied
            ? directListing.conversion_rate ?? 1
            : 1)
        : (directListing.display_sales_price ??
          directListing.display_regular_price);
      return total + price * line.quantity;
    }
    const selected = JSON.stringify(
      Object.entries(line.selected_attributes).sort(([a], [b]) =>
        a.localeCompare(b),
      ),
    );
    const cartLine = selectedCartItems.find(
      (item) =>
        item.listing_id === line.listing_id &&
        JSON.stringify(
          Object.entries(item.selected_attributes).sort(([a], [b]) =>
            a.localeCompare(b),
          ),
        ) === selected,
    );
    return total + (cartLine?.listing?.unit_price ?? 0) * line.quantity;
  }, 0);

  const checkoutCurrency =
    directListing?.display_currency ??
    selectedCartItems[0]?.listing?.currency ??
    requestedCurrency ??
    "GBP";
  const pickupAvailable = Boolean(
    checkoutShop?.address_line && checkoutShop.city && checkoutShop.country,
  );
  const fulfillmentOptions: {
    method: FulfillmentMethod;
    title: string;
    description: string;
    icon: typeof Truck;
  }[] = [
    {
      method: "platform_fulfillment",
      title: "Platform delivery",
      description: "Deliver to your address using an available courier.",
      icon: Truck,
    },
    ...(checkoutShop?.self_fulfillment_enabled
      ? [
          {
            method: "seller_self_fulfillment" as const,
            title: "Seller delivery",
            description:
              "The seller delivers to your address using their configured rates.",
            icon: Store,
          },
        ]
      : []),
    ...(pickupAvailable && checkoutShop
      ? [
          {
            method: "pickup" as const,
            title: "Pickup",
            description: `Collect from ${checkoutShop.name}: ${[
              checkoutShop.address_line,
              checkoutShop.city,
              checkoutShop.state,
              checkoutShop.country,
            ]
              .filter(Boolean)
              .join(", ")}`,
            icon: Store,
          },
        ]
      : []),
  ];

  const updateForm = (name: keyof ShippingForm, value: string) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  const updateDeliveryAddress = (address: GooglePlaceAddress | null) => {
    setForm((current) => ({
      ...current,
      addressLine: address?.address_line ?? "",
      city: address?.city ?? "",
      state: address?.state ?? "",
      country: address?.country ?? "",
      countryCode: address?.country_code ?? "",
      postalCode: address?.postal_code ?? "",
      placeId: address?.place_id ?? "",
    }));
    setCheckoutError(null);
  };

  const startCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCheckoutError(null);
    if (!STRIPE_PUBLISHABLE_KEY) {
      setCheckoutError(
        "Online payment is not configured. Please contact customer support.",
      );
      return;
    }
    if (selectedAttributes === null) {
      setCheckoutError("The selected variation is invalid. Return to the item.");
      return;
    }
    if (!checkoutLines.length) {
      setCheckoutError("There are no available items to check out.");
      return;
    }
    if (!fulfillmentMethod) {
      setCheckoutError("Choose a delivery or pickup option to continue.");
      return;
    }
    if (
      fulfillmentMethod !== "pickup" &&
      (!form.placeId ||
        !form.addressLine ||
        !form.city ||
        !form.country ||
        !form.countryCode)
    ) {
      setCheckoutError(
        "Choose a Google Maps delivery address that includes a city and country.",
      );
      return;
    }
    if (
      buyNowSlug &&
      directListing &&
      (directListing.type !== "service" &&
        (quantity < 1 ||
          !Number.isInteger(quantity) ||
          quantity > directListing.stock_quantity))
    ) {
      setCheckoutError("The requested quantity is no longer available.");
      return;
    }
    if (!buyNowSlug && !shopSlug && cartGroups.size > 1) {
      setCheckoutError(
        "Please check out one seller and currency group at a time from your cart.",
      );
      return;
    }

    setIsStarting(true);
    try {
      const initialized = await initializeCheckout({
        email: form.email,
        phone: form.phone,
        first_name: form.firstName,
        last_name: form.lastName || undefined,
        fulfillment_method: fulfillmentMethod,
        shipping_address:
          fulfillmentMethod === "pickup"
            ? {}
            : {
                address_line: form.addressLine,
                city: form.city,
                state: form.state || undefined,
                country: form.country,
                country_code: form.countryCode,
                postal_code: form.postalCode || undefined,
                place_id: form.placeId,
              },
        items: checkoutLines,
        promo_code: promoCode.trim() || undefined,
      });
      const intent = await createPaymentIntent(
        initialized.checkout_session_id,
        checkoutCurrency,
      );
      setPayment({
        clientSecret: intent.client_secret,
        checkout: initialized,
        amount: intent.amount,
        currency: intent.currency,
      });
    } catch (error) {
      setCheckoutError(getApiErrorMessage(error));
    } finally {
      setIsStarting(false);
    }
  };

  if (buyNowSlug && listingLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-muted">
        Loading item details…
      </div>
    );
  }

  if (listingError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p role="alert" className="text-sm text-tertiary">
          {listingError}
        </p>
        <Link href="/items" className="mt-5 inline-flex text-sm text-primary">
          Browse listings
        </Link>
      </div>
    );
  }

  if (!buyNowSlug && !cartReady) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-muted">
        Loading your cart…
      </div>
    );
  }

  if (!buyNowSlug && !shopSlug && cartGroups.size > 1) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Choose a seller to check out
        </h1>
        <p className="mt-3 text-sm text-muted">
          Your cart has multiple sellers or currencies. Please choose a group
          from your cart so shipping and totals are calculated correctly.
        </p>
        <Link
          href="/cart"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          Return to cart
        </Link>
      </div>
    );
  }

  if (!buyNowSlug && selectedCartItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold text-foreground">
          No items to check out
        </h1>
        <Link
          href="/cart"
          className="mt-5 inline-flex text-sm font-semibold text-primary"
        >
          Return to cart
        </Link>
      </div>
    );
  }

  const summaryListing = directListing ?? selectedCartItems[0]?.listing;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        href={buyNowSlug ? `/item/${buyNowSlug}` : "/cart"}
        className="mb-6 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted hover:text-primary"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        {buyNowSlug ? "Back to item" : "Back to cart"}
      </Link>
      <h1 className="mb-7 font-heading text-2xl font-bold text-foreground sm:text-3xl">
        Secure checkout
      </h1>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.75fr)]">
        <section className="rounded-3xl border border-border bg-background p-5 shadow-sm sm:p-7">
          {payment ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-heading text-xl font-bold text-foreground">
                  Payment
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Your payment details are encrypted and processed securely.
                </p>
              </div>
              <Elements
                stripe={stripePromise}
                options={{ clientSecret: payment.clientSecret }}
              >
                <StripePaymentForm payment={payment} />
              </Elements>
              <button
                type="button"
                onClick={() => setPayment(null)}
                className="text-sm font-semibold text-muted hover:text-primary"
              >
                Change shipping details
              </button>
            </div>
          ) : (
            <>
              <h2 className="font-heading text-xl font-bold text-foreground">
                Contact details and delivery
              </h2>
              <form onSubmit={startCheckout} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label="First name"
                    name="firstName"
                    value={form.firstName}
                    onChange={updateForm}
                    autoComplete="given-name"
                    required
                  />
                  <FormField
                    label="Last name"
                    name="lastName"
                    value={form.lastName}
                    onChange={updateForm}
                    autoComplete="family-name"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label="Email"
                    name="email"
                    value={form.email}
                    onChange={updateForm}
                    type="email"
                    autoComplete="email"
                    required
                  />
                  <FormField
                    label="Phone"
                    name="phone"
                    value={form.phone}
                    onChange={updateForm}
                    type="tel"
                    autoComplete="tel"
                    required
                  />
                </div>
                <TextInput
                  label="Promo code"
                  name="promoCode"
                  value={promoCode}
                  onChange={(event) =>
                    setPromoCode(event.target.value.toUpperCase())
                  }
                  autoComplete="off"
                  maxLength={40}
                  placeholder="Enter a seller promo code"
                  helperText="Codes apply only to eligible item prices, not delivery."
                />
                <fieldset className="space-y-3">
                  <legend className="text-sm font-semibold text-foreground">
                    How would you like to receive your order?
                  </legend>
                  {fulfillmentOptions.map((option) => {
                    const Icon = option.icon;
                    return (
                      <label
                        key={option.method}
                        className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors ${
                          fulfillmentMethod === option.method
                            ? "border-primary bg-primary/5"
                            : "border-border hover:bg-surface"
                        }`}
                      >
                        <input
                          type="radio"
                          name="fulfillmentMethod"
                          value={option.method}
                          checked={fulfillmentMethod === option.method}
                          onChange={() => {
                            setFulfillmentMethod(option.method);
                            setCheckoutError(null);
                          }}
                          className="mt-1 size-4 accent-primary"
                        />
                        <Icon
                          size={18}
                          className="mt-0.5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-foreground">
                            {option.title}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-muted">
                            {option.description}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </fieldset>

                {fulfillmentMethod &&
                  fulfillmentMethod !== "pickup" && (
                    <section className="space-y-4" aria-label="Delivery address">
                      <h3 className="text-sm font-semibold text-foreground">
                        Delivery address
                      </h3>
                      <GooglePlaceAutocomplete
                        label="Delivery address"
                        value={form.addressLine}
                        placeholder="Search for your delivery address"
                        onPlaceSelected={updateDeliveryAddress}
                        onQueryChange={(value) =>
                          updateForm("addressLine", value)
                        }
                      />
                      {form.placeId && (
                        <p className="text-xs text-muted" aria-live="polite">
                          Delivery area:{" "}
                          {[form.city, form.state, form.country]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      )}
                    </section>
                  )}

                {fulfillmentMethod === "pickup" && checkoutShop && (
                  <div className="rounded-xl border border-border bg-surface p-4 text-sm">
                    <p className="font-semibold text-foreground">
                      Pickup location
                    </p>
                    <p className="mt-1 leading-6 text-muted">
                      {[
                        checkoutShop.address_line,
                        checkoutShop.city,
                        checkoutShop.state,
                        checkoutShop.country,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                )}

                {checkoutError && (
                  <p role="alert" className="text-sm font-medium text-tertiary">
                    {checkoutError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isStarting || !stripePromise}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isStarting ? "Preparing secure payment…" : "Continue to payment"}
                </button>
                {!STRIPE_PUBLISHABLE_KEY && (
                  <p className="text-xs text-muted">
                    Payment setup is not complete. Configure the Stripe
                    publishable key to enable checkout.
                  </p>
                )}
              </form>
            </>
          )}
        </section>

        <aside className="h-fit rounded-3xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <PackageCheck size={19} className="text-primary" aria-hidden="true" />
            <h2 className="font-heading text-lg font-bold text-foreground">
              Order summary
            </h2>
          </div>
          {summaryListing && (
            <div className="mt-5 flex items-center gap-3">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-background">
                {summaryListing.images[0]?.url && (
                  <Image
                    src={summaryListing.images[0].url}
                    alt={summaryListing.title}
                    fill
                    sizes="64px"
                    unoptimized
                    className="object-cover"
                  />
                )}
              </div>
              <p className="line-clamp-2 text-sm font-semibold text-foreground">
                {summaryListing.title}
                {checkoutLines.length > 1 && (
                  <span className="mt-1 block text-xs font-normal text-muted">
                    and {checkoutLines.length - 1} more item(s)
                  </span>
                )}
              </p>
            </div>
          )}
          <dl className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-semibold text-foreground">
                {formatCurrency(
                  payment
                    ? payment.checkout.subtotal *
                        (payment.checkout.total_amount > 0
                          ? payment.amount / payment.checkout.total_amount
                          : 1)
                    : itemsSubtotal,
                  payment?.currency ?? checkoutCurrency,
                )}
              </dd>
            </div>
            {payment && payment.checkout.discount_amount > 0 && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  Promo discount
                  {payment.checkout.promo_code
                    ? ` · ${payment.checkout.promo_code}`
                    : ""}
                </dt>
                <dd className="font-semibold text-primary">
                  -
                  {formatCurrency(
                    payment.checkout.discount_amount *
                      (payment.checkout.total_amount > 0
                        ? payment.amount / payment.checkout.total_amount
                        : 1),
                    payment.currency,
                  )}
                </dd>
              </div>
            )}
            {payment && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  Shipping · {payment.checkout.shipping.courier_name}
                </dt>
                <dd className="font-semibold text-foreground">
                  {formatCurrency(
                    payment.checkout.shipping.price *
                      (payment.checkout.total_amount > 0
                        ? payment.amount / payment.checkout.total_amount
                        : 1),
                    payment.currency,
                  )}
                </dd>
              </div>
            )}
            {payment && (
              <div className="flex justify-between gap-4 border-t border-border pt-3">
                <dt className="font-bold text-foreground">Total</dt>
                <dd className="font-heading text-lg font-bold text-primary">
                  {formatCurrency(
                    payment.amount,
                    payment.currency,
                  )}
                </dd>
              </div>
            )}
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Shipping is finalized from the delivery address before payment.
          </p>
        </aside>
      </div>
    </div>
  );
}
