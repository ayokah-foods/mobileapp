"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import Link from "next/link";
import {
  CircleDollarSign,
  ChevronDown,
  Clock3,
  MapPin,
  Package,
  Truck,
  Wallet,
  CreditCard,
} from "lucide-react";
import {
  GooglePlaceAutocomplete,
  type GooglePlaceAddress,
} from "@/components/common/GooglePlaceAutocomplete";
import { Button } from "@/components/common/Button";
import { PhoneInputGroup } from "@/components/common/PhoneInputGroup";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import StatsCarousel, {
  type StatCardData,
} from "@/components/common/StatsCarousel";
import { TextInput } from "@/components/common/TextInput";
import { getMySellerShop } from "@/services/sellerOnboarding";
import {
  buyShippingQuote,
  createShippingQuote,
  fetchSellerShipments,
  fetchShippingWallet,
  type SellerShipment,
  type SellerShippingWallet,
  type ShippingQuote,
  type ShippingQuoteRequest,
} from "@/services/sellerShipping";

const money = (amount: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(amount);

function formatQuoteExpiry(value: string) {
  const date = new Date(value);
  const suffix =
    date.getDate() % 100 >= 11 && date.getDate() % 100 <= 13
      ? "th"
      : ({ 1: "st", 2: "nd", 3: "rd" }[date.getDate() % 10] ?? "th");
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(
    date,
  );
  const month = new Intl.DateTimeFormat("en-GB", { month: "long" }).format(
    date,
  );
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
  return `${day} ${date.getDate()}${suffix} ${month} ${date.getFullYear()} at ${time}`;
}

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error)
    ? error.response?.data?.detail
    : null;
  return typeof detail === "string" ? detail : fallback;
}

const initialForm: ShippingQuoteRequest = {
  recipient_name: "",
  recipient_email: "",
  recipient_phone: "",
  destination: {
    address_line: "",
    city: "",
    state: "",
    country: "",
    country_code: "",
    postal_code: "",
    place_id: "",
  },
  parcel: {
    description: "",
    weight: 1,
    weight_unit: "kg",
    length: 20,
    width: 15,
    height: 10,
    size_unit: "cm",
    declared_value: 10,
  },
  external_reference: "",
};

const weightUnitOptions = [
  { value: "kg", label: "Kilograms (kg)" },
  { value: "g", label: "Grams (g)" },
  { value: "lb", label: "Pounds (lb)" },
  { value: "oz", label: "Ounces (oz)" },
];

function missingPickupFields(
  shop: Awaited<ReturnType<typeof getMySellerShop>>,
) {
  const fields = [
    ["street address", shop.address_line],
    ["city", shop.city],
    ["state / region", shop.state],
    ["country", shop.country],
    [
      "Google-confirmed shop address (reselect the pickup location)",
      shop.country_code,
    ],
    ["postal code / ZIP", shop.postal_code],
    ["support email", shop.support_email],
  ] as const;
  return fields.filter(([, value]) => !value?.trim()).map(([label]) => label);
}

export default function SellerShippingServicePage() {
  const [wallet, setWallet] = useState<SellerShippingWallet | null>(null);
  const [shipments, setShipments] = useState<SellerShipment[]>([]);
  const [form, setForm] = useState(initialForm);
  const [quote, setQuote] = useState<ShippingQuote | null>(null);
  const [quoteFormExpanded, setQuoteFormExpanded] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pickupIncomplete, setPickupIncomplete] = useState(false);
  const [missingPickup, setMissingPickup] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    const [walletData, shipmentData] = await Promise.all([
      fetchShippingWallet(),
      fetchSellerShipments(),
    ]);
    setWallet(walletData);
    setShipments(shipmentData);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.allSettled([fetchShippingWallet(), fetchSellerShipments()])
      .then(([walletResult, shipmentsResult]) => {
        if (!active) return;
        if (walletResult.status === "fulfilled") {
          setWallet(walletResult.value);
        }
        if (shipmentsResult.status === "fulfilled") {
          setShipments(shipmentsResult.value);
        }

        const failures = [
          walletResult.status === "rejected"
            ? `wallet: ${errorText(walletResult.reason, "request failed")}`
            : null,
          shipmentsResult.status === "rejected"
            ? `shipment history: ${errorText(shipmentsResult.reason, "request failed")}`
            : null,
        ].filter((message): message is string => Boolean(message));
        if (failures.length > 0) {
          toast.error(`Could not load ${failures.join("; ")}.`);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const statsCards: StatCardData[] = [
    {
      label: "Shipping wallet",
      value: money(wallet?.balance ?? 0),
      detail: "Available to buy shipment labels",
      icon: Wallet,
    },

    {
      label: "Total shipments",
      value: new Intl.NumberFormat().format(shipments.length),
      detail: "Shipments created from this account",
      icon: Truck,
    },
    // total spent on shipment
    {
      label: "Total spent",
      value: money(
        shipments.reduce(
          (total, shipment) => total + (shipment.total_gbp ?? 0),
          0,
        ),
      ),
      detail: "Total amount spent on shipments",
      icon: CreditCard,
    },
    {
      label: "Available earnings",
      value: money(wallet?.available_earnings_gbp ?? 0),
      detail: "Eligible earnings you can transfer",
      icon: CircleDollarSign,
    },
  ];

  function updateParcel(
    field: keyof ShippingQuoteRequest["parcel"],
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      parcel: {
        ...current.parcel,
        [field]:
          field === "description" ||
          field === "weight_unit" ||
          field === "size_unit"
            ? value
            : Number(value),
      },
    }));
  }

  async function requestQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setQuote(null);
    if (!form.destination.place_id) {
      toast.error(
        "Choose a delivery address from the Google Maps suggestions.",
      );
      setBusy(false);
      return;
    }
    try {
      const shop = await getMySellerShop();
      const missing = missingPickupFields(shop);
      if (missing.length > 0) {
        setPickupIncomplete(true);
        setMissingPickup(missing);
        toast.error(
          `Complete these shop pickup details in Shop Setup: ${missing.join(", ")}.`,
        );
        return;
      }

      setPickupIncomplete(false);
      setMissingPickup([]);
      const result = await createShippingQuote({
        ...form,
        destination: {
          ...form.destination,
          country_code: form.destination.country_code.toUpperCase(),
        },
      });
      setQuote(result);
      setQuoteFormExpanded(false);
    } catch (reason) {
      const message = errorText(reason, "Could not get a shipping quote.");
      if (message.startsWith("Complete your shop pickup details")) {
        setPickupIncomplete(true);
        setMissingPickup(
          message
            .split("Missing:", 2)[1]
            ?.replace(/\.$/, "")
            .split(",")
            .map((field) => field.trim())
            .filter(Boolean) ?? [],
        );
        toast.error(message);
      } else {
        toast.error(message);
      }
    } finally {
      setBusy(false);
    }
  }

  async function bookShipment() {
    if (!quote) return;
    setBusy(true);
    try {
      const shipment = await buyShippingQuote(quote.id);
      setShipments((current) => [shipment, ...current]);
      setQuote(null);
      setQuoteFormExpanded(true);
      toast.success(`Shipment ${shipment.reference} was booked.`);
      await refresh();
    } catch (reason) {
      toast.error(errorText(reason, "The shipment could not be booked."));
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6">
      {loading ? (
        <p role="status" className="text-sm text-muted">
          Loading your shipping wallet...
        </p>
      ) : (
        <>
          <StatsCarousel
            title="Shipping overview"
            description="Your shipping balance, transferable earnings, and shipment activity."
            cards={statsCards}
            loading={false}
          />

          <div>
            <form
              onSubmit={requestQuote}
              className="space-y-6 rounded-3xl border border-border bg-surface p-5 sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Package className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-heading text-xl font-bold">
                    Create a shipment quote
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Pickup uses your active shop address.
                  </p>
                  {pickupIncomplete && (
                    <div className="mt-2 rounded-xl border border-tertiary/30 bg-tertiary/5 p-3">
                      <p className="text-sm text-tertiary">
                        Missing pickup details:{" "}
                        {missingPickup.length
                          ? missingPickup.join(", ")
                          : "please review Shop Setup"}
                        .
                      </p>
                      <Link
                        href="/seller/setup"
                        className="mt-1 inline-block text-sm font-semibold text-primary underline"
                      >
                        Complete pickup details in Shop Setup
                      </Link>
                    </div>
                  )}
                </div>
                {quote && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-10 shrink-0 px-3 text-sm"
                    aria-expanded={quoteFormExpanded}
                    onClick={() =>
                      setQuoteFormExpanded((expanded) => !expanded)
                    }
                  >
                    {quoteFormExpanded ? "Collapse" : "Edit details"}
                    <ChevronDown
                      className={`size-4 transition-transform ${
                        quoteFormExpanded ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </Button>
                )}
              </div>

              {quoteFormExpanded && (
                <>
                  <fieldset className="space-y-4">
                    <legend className="text-sm font-semibold text-foreground">
                      Recipient
                    </legend>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextInput
                        label="Full name"
                        value={form.recipient_name}
                        onChange={(event) =>
                          setForm((old) => ({
                            ...old,
                            recipient_name: event.target.value,
                          }))
                        }
                        required
                      />
                      <TextInput
                        label="Email"
                        type="email"
                        value={form.recipient_email}
                        onChange={(event) =>
                          setForm((old) => ({
                            ...old,
                            recipient_email: event.target.value,
                          }))
                        }
                        required
                      />
                      <div className="sm:col-span-2">
                        <PhoneInputGroup
                          label="Phone"
                          value={form.recipient_phone}
                          onChange={(value) =>
                            setForm((current) => ({
                              ...current,
                              recipient_phone: value,
                            }))
                          }
                          required
                        />
                      </div>
                    </div>
                  </fieldset>

                  <fieldset className="space-y-4 border-t border-border pt-5">
                    <legend className="flex items-center gap-2 pr-3 text-sm font-semibold text-foreground">
                      <MapPin
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                      Delivery address
                    </legend>
                    <GooglePlaceAutocomplete
                      label="Find delivery address"
                      placeholder="Search for a delivery address"
                      onPlaceSelected={(address: GooglePlaceAddress | null) =>
                        setForm((current) => ({
                          ...current,
                          destination: address
                            ? {
                                address_line: address.address_line,
                                city: address.city,
                                state: address.state,
                                country: address.country,
                                country_code: address.country_code,
                                postal_code: address.postal_code,
                                place_id: address.place_id,
                              }
                            : initialForm.destination,
                        }))
                      }
                    />
                    {form.destination.place_id && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <TextInput
                            label="Street address"
                            value={form.destination.address_line}
                            onChange={(event) =>
                              setForm((current) => ({
                                ...current,
                                destination: {
                                  ...current.destination,
                                  address_line: event.target.value,
                                },
                              }))
                            }
                            minLength={3}
                            maxLength={255}
                            required
                          />
                        </div>
                        <TextInput
                          label="City"
                          value={form.destination.city}
                          readOnly
                        />
                        <TextInput
                          label="State / region"
                          value={form.destination.state ?? ""}
                          readOnly
                        />
                        <TextInput
                          label="Postal code / ZIP"
                          value={form.destination.postal_code ?? ""}
                          readOnly
                        />
                        <TextInput
                          label="Country"
                          value={form.destination.country}
                          readOnly
                        />
                      </div>
                    )}
                  </fieldset>

                  <fieldset className="space-y-4 border-t border-border pt-5">
                    <legend className="flex items-center gap-2 pr-3 text-sm font-semibold text-foreground">
                      <Package
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                      Parcel
                    </legend>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextInput
                        label="Description"
                        value={form.parcel.description}
                        onChange={(event) =>
                          updateParcel("description", event.target.value)
                        }
                        required
                      />
                      <TextInput
                        label="Declared value (GBP)"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={String(form.parcel.declared_value)}
                        onChange={(event) =>
                          updateParcel("declared_value", event.target.value)
                        }
                        required
                      />
                      <TextInput
                        label="Weight"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={String(form.parcel.weight)}
                        onChange={(event) =>
                          updateParcel("weight", event.target.value)
                        }
                        required
                      />
                      <SelectDropdown
                        label="Weight unit"
                        options={weightUnitOptions}
                        value={form.parcel.weight_unit}
                        onChange={(event) =>
                          updateParcel("weight_unit", event.target.value)
                        }
                      />
                      <TextInput
                        label="Length (cm)"
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={String(form.parcel.length)}
                        onChange={(event) =>
                          updateParcel("length", event.target.value)
                        }
                        required
                      />
                      <TextInput
                        label="Width (cm)"
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={String(form.parcel.width)}
                        onChange={(event) =>
                          updateParcel("width", event.target.value)
                        }
                        required
                      />
                      <TextInput
                        label="Height (cm)"
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={String(form.parcel.height)}
                        onChange={(event) =>
                          updateParcel("height", event.target.value)
                        }
                        required
                      />
                      <TextInput
                        label="External order reference (optional)"
                        value={form.external_reference ?? ""}
                        onChange={(event) =>
                          setForm((old) => ({
                            ...old,
                            external_reference: event.target.value,
                          }))
                        }
                      />
                    </div>
                  </fieldset>

                  <Button disabled={busy} loading={busy}>
                    {busy ? "Working..." : "Get shipping quote"}
                  </Button>
                </>
              )}
            </form>
          </div>

          {quote && (
            <section className="overflow-hidden rounded-3xl border border-primary/30 bg-background shadow-sm">
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border bg-primary/5 p-5 sm:p-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
                    Àyòkáh shipping
                  </p>
                  <h2 className="mt-1 font-heading text-2xl font-bold">
                    Shipment quote
                  </h2>
                  <p className="mt-2 text-sm font-medium text-primary">
                    Estimated delivery
                  </p>
                  <p className="mt-1 max-w-xl text-base font-semibold text-foreground">
                    {quote.expected_delivery ??
                      "Confirmed by Àyòkáh after booking"}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">
                    Total
                  </p>
                  <p className="mt-1 font-heading text-3xl font-bold">
                    {money(quote.total_gbp)}
                  </p>
                </div>
              </header>
              <div className="space-y-5 p-5 sm:p-6">
                <div className="grid gap-4 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">
                      Pickup
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {quote.origin.city}, {quote.origin.state},{" "}
                      {quote.origin.country}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {quote.origin.address_line}
                      <br />
                      {quote.origin.postal_code}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">
                      Delivery
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {quote.destination.city}, {quote.destination.state},{" "}
                      {quote.destination.country}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {quote.destination.address_line}
                      <br />
                      {quote.destination.postal_code ||
                        "Postal code unavailable"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">
                      Recipient
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {quote.destination.recipient_name}
                    </p>
                    <p className="mt-1 wrap-break-words text-xs text-muted">
                      {quote.destination.recipient_email}
                      <br />
                      {quote.destination.recipient_phone}
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl border border-border p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">
                    Parcel
                  </p>
                  <div className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
                    <p className="font-semibold">{quote.parcel.description}</p>
                    <p className="text-muted sm:text-right">
                      Declared value{" "}
                      <span className="font-semibold text-foreground">
                        {money(quote.parcel.declared_value)}
                      </span>
                    </p>
                    <p className="text-muted">
                      Weight{" "}
                      <span className="font-semibold text-foreground">
                        {quote.parcel.weight} {quote.parcel.weight_unit}
                      </span>
                    </p>
                    <p className="text-muted sm:text-right">
                      Dimensions{" "}
                      <span className="font-semibold text-foreground">
                        {quote.parcel.length} × {quote.parcel.width} ×{" "}
                        {quote.parcel.height} {quote.parcel.size_unit}
                      </span>
                    </p>
                  </div>
                </div>
                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">Carrier rate</dt>
                    <dd className="font-medium">
                      {money(quote.carrier_cost_gbp)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">Àyòkáh service fee</dt>
                    <dd className="font-medium">
                      {money(quote.service_fee_gbp)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
                    <dt className="font-semibold">Quote total</dt>
                    <dd className="font-bold text-primary">
                      {money(quote.total_gbp)}
                    </dd>
                  </div>
                </dl>
                <div className="flex items-start gap-2 rounded-xl bg-surface p-3 text-sm text-muted">
                  <Clock3
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <p>
                    Quote expires{" "}
                    <span className="font-medium text-foreground">
                      {formatQuoteExpiry(quote.expires_at)}
                    </span>
                  </p>
                </div>
                <Button
                  type="button"
                  disabled={busy}
                  loading={busy}
                  onClick={bookShipment}
                >
                  {busy
                    ? "Booking..."
                    : `Buy shipment for ${money(quote.total_gbp)}`}
                </Button>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
