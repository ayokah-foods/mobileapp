"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { loadStripe } from "@stripe/stripe-js";
import { getStripeAppearance } from "@/lib/stripeAppearance";
import { getDeviceCountryCode } from "@/lib/api";
import { dispatchCheckoutSupportNudge } from "@/lib/checkoutSupportNudge";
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
  confirmCheckoutPayment,
  initializeCheckout,
  recordCheckoutOpened,
  type CheckoutInitResponse,
  type CheckoutItem,
  type FulfillmentMethod,
} from "@/services/commerce";
import {
  fetchPublicListingDetail,
  type PublicListingDetail,
} from "@/services/listings";
import { fetchPublicShopBySlug, type PublicShop } from "@/services/shops";
import { PhoneInputGroup } from "@/components/common/PhoneInputGroup";
import { TextInput } from "@/components/common/TextInput";
import { Radio } from "@/components/common/Radio";
import { Button } from "@/components/common/Button";
import {
  fetchEligiblePromotions,
  previewPromotion,
  type EligiblePromotion,
  type PromotionPreview,
} from "@/services/promotions";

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

type AutomaticDeliveryMethod = Extract<
  FulfillmentMethod,
  "platform_fulfillment" | "seller_self_fulfillment"
>;

function getNowTimestamp() {
  return Date.now();
}

interface PaymentDetails {
  clientSecret: string;
  publishableKey: string;
  checkout: CheckoutInitResponse;
  amount: number;
  currency: string;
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

function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "Checkout could not be started. Please try again.";
}

function isSellerDeliveryUnavailable(error: unknown): boolean {
  if (!axios.isAxiosError(error) || error.response?.status !== 400) {
    return false;
  }

  const detail: unknown = error.response.data?.detail;
  return (
    detail ===
      "Seller delivery is unavailable for this address or order. Choose platform delivery or pickup." ||
    detail === "Seller delivery is not available for this checkout."
  );
}

function parseAttributes(
  value: string | undefined,
): Record<string, string> | null {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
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

function createCheckoutFunnelId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function StripePaymentForm({ payment }: { payment: PaymentDetails }) {
  const router = useRouter();
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentReady, setPaymentReady] = useState(false);
  const [loadTimedOut, setLoadTimedOut] = useState(false);
  const [elementRetry, setElementRetry] = useState(0);

  useEffect(() => {
    if (paymentReady) return;
    const timeout = window.setTimeout(() => {
      setLoadTimedOut(true);
      setErrorMessage(
        "Secure payment fields did not load. Check your connection and retry.",
      );
    }, 20000);
    return () => window.clearTimeout(timeout);
  }, [elementRetry, paymentReady]);

  const submitPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const returnUrl = Capacitor.isNativePlatform()
        ? `https://ayokah.co.uk/checkout/success?checkout_session=${payment.checkout.checkout_session_id}`
        : `${window.location.origin}/checkout/success?checkout_session=${payment.checkout.checkout_session_id}`;
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: returnUrl,
        },
        redirect: "if_required",
      });
      if (result.error) {
        setErrorMessage(
          result.error.message ??
            "Payment was not completed. Please try again.",
        );
        return;
      }
      if (result.paymentIntent?.status === "succeeded") {
        const confirmation = await confirmCheckoutPayment(
          payment.checkout.checkout_session_id,
          result.paymentIntent.id,
        );
        if (confirmation.status !== "succeeded") {
          setErrorMessage(
            "Stripe confirmed payment but it is still processing.",
          );
          return;
        }
        router.replace(
          `/checkout/success?checkout_session=${payment.checkout.checkout_session_id}&payment_intent=${result.paymentIntent.id}`,
        );
        return;
      }
      setErrorMessage(
        "Payment is still processing. Please check again shortly.",
      );
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submitPayment} className="space-y-5">
      <div className="relative">
        {!paymentReady && !loadTimedOut && (
          <div
            role="status"
            aria-label="Loading secure payment fields"
            className="absolute inset-0 z-10 rounded-xl border border-border bg-background p-4"
          >
            <div className="animate-pulse space-y-4">
              <div className="space-y-2">
                <div className="h-3 w-28 rounded bg-surface" />
                <div className="h-11 w-full rounded-xl border border-border bg-surface" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <div className="h-3 w-20 rounded bg-surface" />
                  <div className="h-11 rounded-xl border border-border bg-surface" />
                </div>
                <div className="space-y-2">
                  <div className="h-3 w-16 rounded bg-surface" />
                  <div className="h-11 rounded-xl border border-border bg-surface" />
                </div>
              </div>
              <div className="h-10 w-full rounded-xl bg-surface" />
            </div>
          </div>
        )}
        <div className={`min-h-20 w-full ${paymentReady ? "" : "opacity-0"}`}>
          <PaymentElement
            key={elementRetry}
            onReady={() => {
              setPaymentReady(true);
              setLoadTimedOut(false);
              setErrorMessage(null);
            }}
            onLoadError={(event) => {
              setPaymentReady(false);
              setLoadTimedOut(true);
              setErrorMessage(
                event.error.message ??
                  "Stripe payment fields could not be loaded.",
              );
            }}
          />
        </div>
      </div>
      {errorMessage && (
        <div role="alert" className="space-y-3">
          <p className="text-sm font-medium text-tertiary">{errorMessage}</p>
          {loadTimedOut && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPaymentReady(false);
                setLoadTimedOut(false);
                setErrorMessage(null);
                setElementRetry((attempt) => attempt + 1);
              }}
            >
              Retry payment fields
            </Button>
          )}
        </div>
      )}
      <button
        type="submit"
        disabled={!stripe || !elements || !paymentReady || submitting}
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
  const { cartItems, cartReady, cartSessionId } = useMarketplaceCommerce();
  const checkoutFunnelIdRef = useRef<string | null>(null);
  const openedFunnelIdRef = useRef<string | null>(null);
  const getCheckoutFunnelId = useCallback(() => {
    checkoutFunnelIdRef.current ??= createCheckoutFunnelId();
    return checkoutFunnelIdRef.current;
  }, []);
  const [directListing, setDirectListing] =
    useState<PublicListingDetail | null>(null);
  const [listingLoading, setListingLoading] = useState(Boolean(buyNowSlug));
  const [listingError, setListingError] = useState<string | null>(null);
  const [loadedShop, setLoadedShop] = useState<{
    slug: string;
    shop: PublicShop;
  } | null>(null);
  const [fulfillmentMethod, setFulfillmentMethod] = useState<
    FulfillmentMethod | ""
  >("");
  const [deliveryMethod, setDeliveryMethod] = useState<AutomaticDeliveryMethod>(
    "platform_fulfillment",
  );
  const [pickupSelected, setPickupSelected] = useState(false);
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
  const lastAutoQuoteKey = useRef<string | null>(null);
  const sellerFallbackPlaceId = useRef<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [payment, setPayment] = useState<PaymentDetails | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutQuote, setCheckoutQuote] =
    useState<CheckoutInitResponse | null>(null);
  const [isQuoting, setIsQuoting] = useState(false);
  const [firstCheckoutInteractionAt, setFirstCheckoutInteractionAt] =
    useState<number | null>(null);
  const [quoteAttemptStartedAt, setQuoteAttemptStartedAt] = useState<
    number | null
  >(null);
  const [promoCode, setPromoCode] = useState("");
  const promoCodeRef = useRef("");
  const stripePromise = useMemo(
    () => (payment?.publishableKey ? loadStripe(payment.publishableKey) : null),
    [payment],
  );
  const [eligiblePromotions, setEligiblePromotions] = useState<
    EligiblePromotion[]
  >([]);
  const [promotionPreview, setPromotionPreview] =
    useState<PromotionPreview | null>(null);
  const selectedAttributes = useMemo(
    () => parseAttributes(rawAttributes),
    [rawAttributes],
  );
  const quantity = Number(requestedQuantity ?? "1");

  useEffect(() => {
    if (!cartReady || !cartSessionId) return;
    const funnelId = getCheckoutFunnelId();
    if (openedFunnelIdRef.current === funnelId) return;
    openedFunnelIdRef.current = funnelId;
    void recordCheckoutOpened({
      funnel_id: funnelId,
      session_id: cartSessionId,
    }).catch((error: unknown) => {
      console.error("Could not record checkout funnel entry.", error);
    });
  }, [cartReady, cartSessionId, getCheckoutFunnelId]);

  useEffect(() => {
    const checkoutMain = document.querySelector("main");
    const markCheckoutInteraction = (event: Event) => {
      if (
        !(event.target instanceof Node) ||
        !checkoutMain?.contains(event.target)
      ) {
        return;
      }
      setFirstCheckoutInteractionAt(
        (current) => current ?? getNowTimestamp(),
      );
    };

    document.addEventListener("pointerdown", markCheckoutInteraction, true);
    document.addEventListener("keydown", markCheckoutInteraction, true);
    return () => {
      document.removeEventListener("pointerdown", markCheckoutInteraction, true);
      document.removeEventListener("keydown", markCheckoutInteraction, true);
    };
  }, []);

  useEffect(() => {
    if (!buyNowSlug) return;
    let active = true;
    fetchPublicListingDetail(buyNowSlug, {
      countryCode: getDeviceCountryCode(),
      currency: requestedCurrency,
    })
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
  }, [buyNowSlug, requestedCurrency]);

  const selectedCartItems = useMemo(() => {
    if (!shopSlug) return cartItems;
    return cartItems.filter((item) => item.listing?.shop?.slug === shopSlug);
  }, [cartItems, shopSlug]);

  const checkoutShopSlug =
    shopSlug ??
    directListing?.shop?.slug ??
    selectedCartItems[0]?.listing?.shop?.slug;
  const checkoutShop =
    loadedShop && loadedShop.slug === checkoutShopSlug ? loadedShop.shop : null;
  const isMultiSellerCheckout =
    !buyNowSlug &&
    new Set(
      selectedCartItems
        .map((item) => item.listing?.shop?.slug)
        .filter((sellerSlug): sellerSlug is string => Boolean(sellerSlug)),
    ).size > 1;

  useEffect(() => {
    if (!checkoutShopSlug) return;

    let active = true;
    fetchPublicShopBySlug(checkoutShopSlug)
      .then((shop) => {
        if (active) setLoadedShop({ slug: checkoutShopSlug, shop });
      })
      .catch((error: unknown) => {
        console.error(
          "Could not load delivery availability for this shop.",
          error,
        );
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

  useEffect(() => {
    const listingIds = [
      ...new Set(checkoutLines.map((line) => line.listing_id)),
    ];
    if (!listingIds.length) return;

    let active = true;
    fetchEligiblePromotions(listingIds)
      .then((promotions) => {
        if (!active) return;
        setEligiblePromotions(promotions);
      })
      .catch((error: unknown) => {
        if (active) {
          console.error("Could not load checkout promotions.", error);
          setEligiblePromotions([]);
        }
      });

    return () => {
      active = false;
    };
  }, [checkoutLines]);

  const checkoutCurrencies = useMemo(
    () =>
      new Set(selectedCartItems.map((item) => item.listing?.currency ?? "")),
    [selectedCartItems],
  );

  const summaryItems = checkoutLines.map((line) => {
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
      const basePrice = variant
        ? variant.price
        : (directListing.sales_price ?? directListing.regular_price);
      const displayRate = directListing.conversion_applied
        ? (directListing.conversion_rate ?? 1)
        : 1;
      return {
        id: line.listing_id,
        title: directListing.title,
        imageUrl: directListing.images[0]?.url,
        quantity: line.quantity,
        baseSubtotal: basePrice * line.quantity,
        subtotal: basePrice * displayRate * line.quantity,
      };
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
    return {
      id: line.listing_id,
      title: cartLine?.listing?.title ?? `Item #${line.listing_id}`,
      imageUrl: cartLine?.listing?.images[0]?.url,
      quantity: line.quantity,
      baseSubtotal: (cartLine?.listing?.unit_price ?? 0) * line.quantity,
      subtotal:
        (cartLine?.listing?.display_unit_price ??
          cartLine?.listing?.unit_price ??
          0) * line.quantity,
    };
  });
  const itemsSubtotal = summaryItems.reduce(
    (total, item) => total + item.subtotal,
    0,
  );

  const checkoutCurrency =
    requestedCurrency ??
    directListing?.display_currency ??
    selectedCartItems[0]?.listing?.display_currency ??
    "GBP";
  const checkoutDisplayRate = directListing?.conversion_applied
    ? (directListing.conversion_rate ?? 1)
    : (selectedCartItems[0]?.listing?.conversion_rate ?? 1);
  const displayedCheckout = payment?.checkout ?? checkoutQuote;
  const appliedDiscount = isMultiSellerCheckout
    ? (displayedCheckout?.discount_amount ?? 0)
    : promotionPreview
      ? (displayedCheckout?.discount_amount ?? promotionPreview.discount_amount)
      : (displayedCheckout?.discount_amount ?? 0);
  const normalizeLocation = (value: string | null | undefined) =>
    (value ?? "").trim().toLocaleLowerCase();
  const sellerStateMatchesBuyer = Boolean(
    form.state.trim() &&
    checkoutShop?.state?.trim() &&
    normalizeLocation(form.state) === normalizeLocation(checkoutShop.state),
  );
  const preferredDeliveryMethod: AutomaticDeliveryMethod =
    !isMultiSellerCheckout &&
    checkoutShop?.self_fulfillment_enabled &&
    sellerStateMatchesBuyer
      ? "seller_self_fulfillment"
      : "platform_fulfillment";
  useEffect(() => {
    if (
      !form.placeId ||
      (!checkoutShop && !isMultiSellerCheckout) ||
      pickupSelected ||
      fulfillmentMethod
    ) {
      return;
    }

    const placeKey = `${checkoutShop?.id ?? "multiple-sellers"}:${form.placeId}`;
    const resolvedMethod =
      sellerFallbackPlaceId.current === placeKey
        ? "platform_fulfillment"
        : preferredDeliveryMethod;
    setDeliveryMethod(resolvedMethod);
  }, [
    checkoutShop,
    fulfillmentMethod,
    form.placeId,
    form.state,
    isMultiSellerCheckout,
    pickupSelected,
    preferredDeliveryMethod,
  ]);

  const pickupAvailable =
    !isMultiSellerCheckout && (checkoutShop?.pickup_available ?? false);
  const fulfillmentOptions: {
    method: FulfillmentMethod;
    title: string;
    description: string;
    icon: typeof Truck;
  }[] = [
    {
      method: deliveryMethod,
      title:
        deliveryMethod === "seller_self_fulfillment"
          ? "Seller delivery"
          : "Platform delivery",
      description:
        deliveryMethod === "seller_self_fulfillment"
          ? "The seller delivers to your address using their configured rates."
          : "Deliver to your address using an available courier.",
      icon: deliveryMethod === "seller_self_fulfillment" ? Store : Truck,
    },
    ...(pickupAvailable && checkoutShop
      ? [
          {
            method: "pickup" as const,
            title: "Pickup",
            description:
              "Collect from this seller. Exact location details are shared when the order is ready.",
            icon: Store,
          },
        ]
      : []),
  ];

  const updateForm = (name: keyof ShippingForm, value: string) => {
    setForm((current) => ({ ...current, [name]: value }));
    setCheckoutQuote(null);
    setQuoteAttemptStartedAt(null);
    setPromotionPreview(null);
    setIsQuoting(false);
  };

  const updateDeliveryAddress = (address: GooglePlaceAddress | null) => {
    sellerFallbackPlaceId.current = null;
    lastAutoQuoteKey.current = null;
    const nextDeliveryMethod: AutomaticDeliveryMethod =
      !isMultiSellerCheckout &&
      checkoutShop?.self_fulfillment_enabled &&
      address?.state?.trim() &&
      checkoutShop.state?.trim() &&
      normalizeLocation(address.state) === normalizeLocation(checkoutShop.state)
        ? "seller_self_fulfillment"
        : "platform_fulfillment";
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
    setPickupSelected(false);
    setDeliveryMethod(nextDeliveryMethod);
    setFulfillmentMethod("");
    setCheckoutQuote(null);
    setQuoteAttemptStartedAt(null);
    setCheckoutError(null);
    setIsQuoting(false);
  };

  const updateDeliveryQuery = (value: string) => {
    sellerFallbackPlaceId.current = null;
    lastAutoQuoteKey.current = null;
    setForm((current) => ({
      ...current,
      addressLine: value,
      city: "",
      state: "",
      country: "",
      countryCode: "",
      postalCode: "",
      placeId: "",
    }));
    setPickupSelected(false);
    setDeliveryMethod("platform_fulfillment");
    setFulfillmentMethod("");
    setCheckoutQuote(null);
    setQuoteAttemptStartedAt(null);
    setCheckoutError(null);
    setIsQuoting(false);
  };

  const checkoutPayload = useCallback(
    (
      method: FulfillmentMethod,
      code = promoCodeRef.current,
    ): Parameters<typeof initializeCheckout>[0] => ({
      email: form.email,
      phone: form.phone,
      first_name: form.firstName,
      last_name: form.lastName || undefined,
      fulfillment_method: method,
      session_id: cartSessionId ?? undefined,
      funnel_id: getCheckoutFunnelId(),
      shipping_address:
        method === "pickup"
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
      promo_code: isMultiSellerCheckout ? undefined : code?.trim() || undefined,
    }),
    [
      cartSessionId,
      checkoutLines,
      form,
      getCheckoutFunnelId,
      isMultiSellerCheckout,
    ],
  );

  useEffect(() => {
    if (
      (!checkoutShop && !isMultiSellerCheckout) ||
      checkoutLines.length === 0 ||
      !form.email.trim() ||
      !form.firstName.trim() ||
      !form.phone.trim() ||
      !fulfillmentMethod ||
      !form.placeId ||
      !form.addressLine.trim() ||
      !form.city.trim() ||
      !form.country.trim() ||
      !form.countryCode
    ) {
      return;
    }

    const method: FulfillmentMethod = isMultiSellerCheckout
      ? "platform_fulfillment"
      : fulfillmentMethod;
    const quoteKey = (quoteMethod: FulfillmentMethod) =>
      JSON.stringify([
        checkoutShop?.id ?? null,
        isMultiSellerCheckout,
        quoteMethod,
        form.email.trim(),
        form.phone.trim(),
        form.firstName.trim(),
        form.lastName.trim(),
        form.addressLine.trim(),
        form.city.trim(),
        form.state.trim(),
        form.country.trim(),
        form.countryCode,
        form.postalCode,
        form.placeId,
        checkoutLines,
      ]);
    const requestKey = quoteKey(method);
    if (lastAutoQuoteKey.current === requestKey) return;

    let active = true;
    const timeoutId = window.setTimeout(() => {
      lastAutoQuoteKey.current = requestKey;
      setCheckoutQuote(null);
      setCheckoutError(null);
      setIsQuoting(true);
      setFulfillmentMethod(method);
      if (method !== "pickup") setDeliveryMethod(method);
      setQuoteAttemptStartedAt(
        method === "pickup" ? null : getNowTimestamp(),
      );

      const requestQuote = async () => {
        let resolvedMethod = method;
        try {
          let quote: CheckoutInitResponse;
          try {
            quote = await initializeCheckout(checkoutPayload(resolvedMethod));
          } catch (error) {
            if (
              isMultiSellerCheckout ||
              resolvedMethod !== "seller_self_fulfillment" ||
              !isSellerDeliveryUnavailable(error)
            ) {
              throw error;
            }
            if (!active) return;
            if (!checkoutShop) {
              throw new Error(
                "Seller delivery is unavailable for this checkout.",
              );
            }

            sellerFallbackPlaceId.current = `${checkoutShop.id}:${form.placeId}`;
            resolvedMethod = "platform_fulfillment";
            lastAutoQuoteKey.current = quoteKey(resolvedMethod);
            setDeliveryMethod(resolvedMethod);
            setFulfillmentMethod(resolvedMethod);
            setQuoteAttemptStartedAt(getNowTimestamp());
            quote = await initializeCheckout(checkoutPayload(resolvedMethod));
          }
          if (active) {
            setCheckoutQuote(quote);
            setQuoteAttemptStartedAt(null);
          }
        } catch (error) {
          if (active) setCheckoutError(getApiErrorMessage(error));
        } finally {
          if (active) setIsQuoting(false);
        }
      };

      void requestQuote();
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [
    checkoutLines,
    checkoutPayload,
    checkoutShop,
    form.addressLine,
    form.city,
    form.country,
    form.countryCode,
    form.email,
    form.firstName,
    form.lastName,
    form.placeId,
    form.phone,
    form.postalCode,
    form.state,
    fulfillmentMethod,
    isMultiSellerCheckout,
    preferredDeliveryMethod,
  ]);

  useEffect(() => {
    if (
      firstCheckoutInteractionAt === null ||
      quoteAttemptStartedAt === null ||
      checkoutQuote ||
      payment
    ) {
      return;
    }

    const deadline =
      Math.max(firstCheckoutInteractionAt, quoteAttemptStartedAt) + 50_000;
    const timeoutId = window.setTimeout(() => {
      dispatchCheckoutSupportNudge("shipping");
    }, Math.max(0, deadline - getNowTimestamp()));
    return () => window.clearTimeout(timeoutId);
  }, [
    checkoutQuote,
    firstCheckoutInteractionAt,
    payment,
    quoteAttemptStartedAt,
  ]);

  useEffect(() => {
    if (!payment || firstCheckoutInteractionAt === null) return;

    const deadline = firstCheckoutInteractionAt + 30_000;
    const timeoutId = window.setTimeout(() => {
      dispatchCheckoutSupportNudge("payment");
    }, Math.max(0, deadline - getNowTimestamp()));
    return () => window.clearTimeout(timeoutId);
  }, [firstCheckoutInteractionAt, payment]);

  const applyPromotion = async (promotion: EligiblePromotion) => {
    promoCodeRef.current = promotion.promo_code;
    setPromoCode(promotion.promo_code);
    setCheckoutQuote(null);
    setQuoteAttemptStartedAt(null);
    setPromotionPreview(null);
    setCheckoutError(null);
    setIsQuoting(true);
    try {
      const preview = await previewPromotion(
        promotion.promo_code,
        checkoutLines,
      );
      setPromotionPreview(preview);
      if (fulfillmentMethod && form.placeId) {
        setQuoteAttemptStartedAt(
          fulfillmentMethod === "pickup" ? null : getNowTimestamp(),
        );
        const quote = await initializeCheckout(
          checkoutPayload(fulfillmentMethod, promotion.promo_code),
        );
        setCheckoutQuote(quote);
        setQuoteAttemptStartedAt(null);
      }
    } catch (error) {
      promoCodeRef.current = "";
      setPromoCode("");
      setCheckoutError(getApiErrorMessage(error));
    } finally {
      setIsQuoting(false);
    }
  };

  const startCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCheckoutError(null);
    if (selectedAttributes === null) {
      setCheckoutError(
        "The selected variation is invalid. Return to the item.",
      );
      return;
    }
    if (!checkoutLines.length) {
      setCheckoutError("There are no available items to check out.");
      return;
    }
    if (
      !form.placeId ||
      !form.addressLine ||
      !form.city ||
      !form.country ||
      !form.countryCode
    ) {
      setCheckoutError(
        "Choose a Google Maps delivery address that includes a city and country.",
      );
      return;
    }
    if (!fulfillmentMethod) {
      setCheckoutError("Choose a delivery or pickup option to continue.");
      return;
    }
    if (
      buyNowSlug &&
      directListing &&
      directListing.type !== "service" &&
      (quantity < 1 ||
        !Number.isInteger(quantity) ||
        quantity > directListing.stock_quantity)
    ) {
      setCheckoutError("The requested quantity is no longer available.");
      return;
    }
    if (!buyNowSlug && !shopSlug && checkoutCurrencies.size > 1) {
      setCheckoutError(
        "Please check out items in one currency group at a time.",
      );
      return;
    }

    setIsStarting(true);
    try {
      let initialized: CheckoutInitResponse;
      if (checkoutQuote?.shipping.method === fulfillmentMethod) {
        initialized = checkoutQuote;
      } else {
        setQuoteAttemptStartedAt(
          fulfillmentMethod === "pickup" ? null : getNowTimestamp(),
        );
        initialized = await initializeCheckout(
          checkoutPayload(fulfillmentMethod, promoCode),
        );
        setCheckoutQuote(initialized);
        setQuoteAttemptStartedAt(null);
      }
      const intent = await createPaymentIntent(initialized.checkout_session_id);
      setPayment({
        clientSecret: intent.client_secret,
        publishableKey: intent.publishable_key,
        checkout: initialized,
        amount: intent.amount,
        currency: "GBP",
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

  if (!buyNowSlug && !shopSlug && checkoutCurrencies.size > 1) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Choose a seller to check out
        </h1>
        <p className="mt-3 text-sm text-muted">
          Your cart has items in different currencies. Please choose one
          currency group from your cart so totals are calculated correctly.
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
                options={{
                  clientSecret: payment.clientSecret,
                  appearance: getStripeAppearance(),
                }}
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
                <div className="grid gap-4 sm:grid-cols-1">
                  <FormField
                    label="Email"
                    name="email"
                    value={form.email}
                    onChange={updateForm}
                    type="email"
                    autoComplete="email"
                    required
                  />
                  <PhoneInputGroup
                    label="Phone"
                    name="phone"
                    value={form.phone}
                    onChange={(value) => updateForm("phone", value)}
                    preferDeviceCountry
                    autoComplete="tel"
                    required
                  />
                </div>
                <section className="space-y-4" aria-label="Delivery address">
                  <h3 className="text-sm font-semibold text-foreground">
                    Delivery address
                  </h3>
                  <GooglePlaceAutocomplete
                    label=""
                    value={form.addressLine}
                    placeholder="Search for your delivery address"
                    onPlaceSelected={updateDeliveryAddress}
                    onQueryChange={updateDeliveryQuery}
                  />
                  {form.placeId && (
                    <div className="space-y-3">
                      <p className="text-xs text-muted" aria-live="polite">
                        Review the address details selected from Google Maps.
                      </p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <TextInput
                          label="Street address"
                          name="addressLine"
                          value={form.addressLine}
                          onChange={(event) =>
                            updateForm("addressLine", event.target.value)
                          }
                          autoComplete="address-line1"
                          maxLength={255}
                          required
                          containerClassName="sm:col-span-2"
                        />
                        {/* <TextInput
                          label="City"
                          name="city"
                          value={form.city}
                          readOnly
                          className="read-only:cursor-default read-only:bg-surface"
                        />
                        <TextInput
                          label="State or region"
                          name="state"
                          value={form.state}
                          readOnly
                          className="read-only:cursor-default read-only:bg-surface"
                        />
                        <TextInput
                          label="Country"
                          name="country"
                          value={form.country}
                          readOnly
                          className="read-only:cursor-default read-only:bg-surface"
                        />
                        <TextInput
                          label="Postal code"
                          name="postalCode"
                          value={form.postalCode}
                          readOnly
                          className="read-only:cursor-default read-only:bg-surface"
                        /> */}
                      </div>
                    </div>
                  )}
                </section>

                {form.placeId && (
                  <fieldset className="space-y-3">
                    <legend className="text-sm font-semibold text-foreground">
                      How would you like to receive your order?
                    </legend>
                    <p className="text-xs text-muted">
                      Available delivery options are based on your selected
                      address.
                    </p>
                    {fulfillmentOptions.map((option) => {
                      const Icon = option.icon;
                      return (
                        <Radio
                          key={option.method}
                          name="fulfillmentMethod"
                          value={option.method}
                          checked={fulfillmentMethod === option.method}
                          disabled={isQuoting}
                          onChange={() => {
                            setFulfillmentMethod(option.method);
                            setPickupSelected(option.method === "pickup");
                            if (option.method !== "pickup") {
                              setDeliveryMethod(option.method);
                            }
                          }}
                          containerClassName={`w-full rounded-xl border p-4 transition-colors ${
                            fulfillmentMethod === option.method
                              ? "border-primary bg-primary/5"
                              : "border-border hover:bg-surface"
                          }`}
                          label={
                            <span className="flex min-w-0 items-start gap-3">
                              <Icon
                                size={18}
                                className="mt-0.5 shrink-0 text-primary"
                                aria-hidden="true"
                              />
                              <span className="min-w-0">
                                <span className="block font-semibold text-foreground">
                                  {option.title}
                                </span>
                                <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                                  {option.description}
                                </span>
                              </span>
                            </span>
                          }
                        />
                      );
                    })}
                    {isQuoting && (
                      <p className="text-xs text-muted" role="status">
                        Calculating the delivery fee…
                      </p>
                    )}
                  </fieldset>
                )}

                {fulfillmentMethod === "pickup" && checkoutShop && (
                  <div className="rounded-xl border border-border bg-surface p-4 text-sm">
                    <p className="font-semibold text-foreground">
                      Pickup from{" "}
                      {[checkoutShop.state, checkoutShop.country]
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
                  disabled={isStarting || isQuoting}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isStarting
                    ? "Preparing secure payment…"
                    : "Continue to payment"}
                </button>
              </form>
            </>
          )}
        </section>

        <aside className="h-fit rounded-3xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <PackageCheck
              size={19}
              className="text-primary"
              aria-hidden="true"
            />
            <h2 className="font-heading text-lg font-bold text-foreground">
              Order summary
            </h2>
          </div>
          <div className="mt-5 space-y-4">
            {summaryItems.map((item, itemIndex) => {
              const promotions = isMultiSellerCheckout
                ? []
                : eligiblePromotions.filter((promotion) =>
                    promotion.listing_ids.includes(item.id),
                  );
              return (
                <div key={`${item.id}-${itemIndex}`} className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-background">
                      {item.imageUrl && (
                        <Image
                          src={item.imageUrl}
                          alt={item.title}
                          fill
                          sizes="64px"
                          unoptimized
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-sm font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {item.quantity} ×{" "}
                        {formatCurrency(
                          item.subtotal / item.quantity,
                          checkoutCurrency,
                        )}
                      </p>
                    </div>
                  </div>
                  {promotions.map((promotion) => {
                    const eligibleSubtotal = summaryItems
                      .filter((candidate) =>
                        promotion.listing_ids.includes(candidate.id),
                      )
                      .reduce(
                        (total, candidate) => total + candidate.baseSubtotal,
                        0,
                      );
                    const totalDiscount =
                      eligibleSubtotal < promotion.minimum_subtotal
                        ? 0
                        : promotion.discount_type === "percentage"
                          ? eligibleSubtotal * (promotion.discount_value / 100)
                          : Math.min(
                              promotion.discount_value,
                              eligibleSubtotal,
                            );
                    const itemDiscount =
                      eligibleSubtotal > 0
                        ? Math.round(
                            (totalDiscount *
                              (item.baseSubtotal / eligibleSubtotal) +
                              Number.EPSILON) *
                              100,
                          ) / 100
                        : 0;
                    const applied =
                      displayedCheckout?.promo_code === promotion.promo_code ||
                      promotionPreview?.promo_code === promotion.promo_code;
                    return (
                      <div
                        key={promotion.id}
                        className="rounded-xl border border-primary/25 bg-primary/5 p-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-primary">
                              {promotion.discount_type === "percentage"
                                ? `${promotion.discount_value}% off`
                                : `${formatCurrency(
                                    promotion.discount_value *
                                      checkoutDisplayRate,
                                    checkoutCurrency,
                                  )} off`}
                            </p>
                            {itemDiscount > 0 && (
                              <p className="mt-1 text-xs font-medium text-foreground">
                                Saves{" "}
                                {formatCurrency(
                                  itemDiscount * checkoutDisplayRate,
                                  checkoutCurrency,
                                )}{" "}
                                on this item
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <input
                            aria-label={`Coupon for ${item.title}`}
                            value={promotion.promo_code}
                            readOnly
                            className="min-h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm font-semibold uppercase text-foreground outline-none"
                          />
                          <button
                            type="button"
                            disabled={isQuoting}
                            onClick={() => void applyPromotion(promotion)}
                            className="min-h-10 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground disabled:opacity-60"
                          >
                            {applied ? "Applied" : "Apply"}
                          </button>
                        </div>
                        {eligibleSubtotal < promotion.minimum_subtotal && (
                          <p className="mt-2 text-xs text-tertiary">
                            Add{" "}
                            {formatCurrency(
                              (promotion.minimum_subtotal - eligibleSubtotal) *
                                checkoutDisplayRate,
                              checkoutCurrency,
                            )}{" "}
                            more from eligible items to use this code.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
          <dl className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-semibold text-foreground">
                {formatCurrency(
                  displayedCheckout
                    ? displayedCheckout.subtotal * checkoutDisplayRate
                    : itemsSubtotal,
                  checkoutCurrency,
                )}
              </dd>
            </div>
            {!isMultiSellerCheckout && appliedDiscount > 0 && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  Promo discount
                  {(displayedCheckout?.promo_code ??
                  promotionPreview?.promo_code)
                    ? ` · ${
                        displayedCheckout?.promo_code ??
                        promotionPreview?.promo_code
                      }`
                    : ""}
                </dt>
                <dd className="font-semibold text-primary">
                  -
                  {formatCurrency(
                    appliedDiscount * checkoutDisplayRate,
                    checkoutCurrency,
                  )}
                </dd>
              </div>
            )}
            {displayedCheckout && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  Shipping · {displayedCheckout.shipping.courier_name}
                </dt>
                <dd className="font-semibold text-foreground">
                  {formatCurrency(
                    displayedCheckout.shipping.price * checkoutDisplayRate,
                    checkoutCurrency,
                  )}
                </dd>
              </div>
            )}
            {displayedCheckout &&
              displayedCheckout.shipping.method !== "pickup" && (
                <div className="flex flex-col gap-1">
                  <dt className="text-muted">Estimated delivery</dt>
                  <dd className="text-right font-medium text-foreground">
                    {displayedCheckout.shipping.expected_date}
                  </dd>
                </div>
              )}
            {displayedCheckout && (
              <div className="flex justify-between gap-4 border-t border-border pt-3">
                <dt className="font-bold text-foreground">Total</dt>
                <dd className="font-heading text-lg font-bold text-primary">
                  {formatCurrency(
                    displayedCheckout.total_amount * checkoutDisplayRate,
                    checkoutCurrency,
                  )}
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </div>
  );
}
