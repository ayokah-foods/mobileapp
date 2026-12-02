"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import axios from "axios";
import toast from "react-hot-toast";
import Link from "next/link";
import {
  CircleDollarSign,
  MapPin,
  Package,
  Truck,
  Wallet,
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

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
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

function missingPickupFields(shop: Awaited<ReturnType<typeof getMySellerShop>>) {
  const fields = [
    ["street address", shop.address_line],
    ["city", shop.city],
    ["state / region", shop.state],
    ["country", shop.country],
    ["Google-confirmed shop address (reselect the pickup location)", shop.country_code],
    ["postal code / ZIP", shop.postal_code],
    ["support email", shop.support_email],
  ] as const;
  return fields
    .filter(([, value]) => !value?.trim())
    .map(([label]) => label);
}

export default function SellerShippingServicePage() {
  const [wallet, setWallet] = useState<SellerShippingWallet | null>(null);
  const [shipments, setShipments] = useState<SellerShipment[]>([]);
  const [form, setForm] = useState(initialForm);
  const [quote, setQuote] = useState<ShippingQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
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
          setError(`Could not load ${failures.join("; ")}.`);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const statsCards: StatCardData[] = [
    {
      label: "Shipping wallet",
      value: money(wallet?.balance ?? 0),
      detail: "Available to buy shipment labels",
      icon: Wallet,
    },
    {
      label: "Available earnings",
      value: money(wallet?.available_earnings_gbp ?? 0),
      detail: "Eligible earnings you can transfer",
      icon: CircleDollarSign,
    },
    {
      label: "Total shipments",
      value: new Intl.NumberFormat().format(shipments.length),
      detail: "Shipments created from this account",
      icon: Truck,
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
    setError("");
    setNotice("");
    setQuote(null);
    if (!form.destination.place_id) {
      setError("Choose a delivery address from the Google Maps suggestions.");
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
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  }

  async function bookShipment() {
    if (!quote) return;
    setBusy(true);
    setError("");
    try {
      const shipment = await buyShippingQuote(quote.id);
      setShipments((current) => [shipment, ...current]);
      setQuote(null);
      setNotice(`Shipment ${shipment.reference} was booked.`);
      await refresh();
    } catch (reason) {
      setError(errorText(reason, "The shipment could not be booked."));
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Seller shipping</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">Shipping service</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted">
          Get a carrier quote, fund your separate GBP shipping wallet, and buy a shipment label.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-tertiary/30 bg-tertiary/5 p-3 text-sm text-tertiary"
        >
          <p>{error}</p>
          {loading === false && (
            <Button
              type="button"
              variant="ghost"
              className="min-h-9 px-3 text-sm text-primary"
              onClick={() => {
                setLoading(true);
                setError("");
                setLoadAttempt((attempt) => attempt + 1);
              }}
            >
              Try again
            </Button>
          )}
        </div>
      )}
      {notice && <p role="status" className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
      {loading ? (
        <p role="status" className="text-sm text-muted">Loading your shipping wallet...</p>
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
              <div className="flex gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Package className="size-5" aria-hidden="true" />
                </span>
                <div>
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
                          : "please review Shop Setup"}.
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
              </div>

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
                  <MapPin className="size-4 text-primary" aria-hidden="true" />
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
                  <Package className="size-4 text-primary" aria-hidden="true" />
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
            </form>

          </div>

          {quote && (
            <section className="space-y-3 rounded-2xl border border-primary/30 bg-primary/5 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-heading text-lg font-bold">Quote from {quote.provider}</h2>
                  <p className="mt-1 text-sm text-muted">{quote.expected_delivery ?? "Delivery estimate not provided"}</p>
                </div>
                <p className="text-2xl font-bold">{money(quote.total_gbp)}</p>
              </div>
              <p className="text-sm text-muted">
                Carrier {money(quote.carrier_cost_gbp)} · Ayokah service fee {money(quote.service_fee_gbp)} · Expires {new Date(quote.expires_at).toLocaleString()}
              </p>
              <Button type="button" disabled={busy} loading={busy} onClick={bookShipment}>
                {busy ? "Booking..." : `Buy shipment for ${money(quote.total_gbp)}`}
              </Button>
            </section>
          )}

        </>
      )}
    </section>
  );
}

