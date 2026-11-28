"use client";

import { useCallback, useEffect, useState } from "react";
import {
  LoaderCircle,
  Plus,
  Save,
  Trash2,
  Truck,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getSellerFulfillmentConfig,
  saveSellerFulfillmentConfig,
  type SellerFulfillmentConfig,
  type SellerFulfillmentRate,
  type SellerFulfillmentZone,
} from "@/services/sellerFulfillment";

const emptyRate = (): SellerFulfillmentRate => ({
  min_weight_kg: 0,
  max_weight_kg: null,
  price_per_kg: 0,
  estimated_min_days: 1,
  estimated_max_days: 5,
});

const emptyZone = (): SellerFulfillmentZone => ({
  country_code: "",
  state: null,
  city: null,
  currency: "",
  contact_name: "",
  contact_email: "",
  contact_phone: "",
  is_active: true,
  rates: [emptyRate()],
});

const fieldClassName =
  "min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
const labelClassName = "grid gap-1.5 text-sm font-medium text-foreground";

export default function SellerShopSettingsPage() {
  const [config, setConfig] = useState<SellerFulfillmentConfig>({
    enabled: false,
    zones: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getSellerFulfillmentConfig()
      .then((savedConfig) => {
        if (active) setConfig(savedConfig);
      })
      .catch((loadError: unknown) => {
        console.error("Could not load self-fulfilment settings.", loadError);
        if (active) {
          setError("Could not load your delivery settings. Please try again.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateZone = useCallback(
    <K extends keyof SellerFulfillmentZone>(
      index: number,
      key: K,
      value: SellerFulfillmentZone[K],
    ) => {
      setConfig((current) => ({
        ...current,
        zones: current.zones.map((zone, zoneIndex) =>
          zoneIndex === index ? { ...zone, [key]: value } : zone,
        ),
      }));
    },
    [],
  );

  const updateRate = (
    zoneIndex: number,
    rateIndex: number,
    updates: Partial<SellerFulfillmentRate>,
  ) => {
    setConfig((current) => ({
      ...current,
      zones: current.zones.map((zone, currentZoneIndex) =>
        currentZoneIndex === zoneIndex
          ? {
              ...zone,
              rates: zone.rates.map((rate, currentRateIndex) =>
                currentRateIndex === rateIndex
                  ? { ...rate, ...updates }
                  : rate,
              ),
            }
          : zone,
      ),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const savedConfig = await saveSellerFulfillmentConfig(config);
      setConfig(savedConfig);
      toast.success("Self-fulfilment settings saved.");
    } catch (saveError: unknown) {
      console.error("Could not save self-fulfilment settings.", saveError);
      const message =
        typeof saveError === "object" &&
        saveError !== null &&
        "response" in saveError &&
        typeof saveError.response === "object" &&
        saveError.response !== null &&
        "data" in saveError.response &&
        typeof saveError.response.data === "object" &&
        saveError.response.data !== null &&
        "detail" in saveError.response.data &&
        typeof saveError.response.data.detail === "string"
          ? saveError.response.data.detail
          : "Could not save your delivery settings. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <LoaderCircle
          className="size-7 animate-spin text-primary"
          aria-label="Loading self-fulfilment settings"
        />
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="flex gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Truck className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-foreground">
              Self-fulfilment
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
              Set delivery areas, per-kilogram weight bands, delivery estimates,
              and the contact customers should use after their order is paid.
              If no matching rate is available, checkout uses the existing
              courier options.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          {saving ? "Saving…" : "Save settings"}
        </button>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm text-tertiary"
        >
          {error}
        </p>
      )}

      <section className="rounded-2xl border border-border bg-background p-5 sm:p-6">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(event) =>
              setConfig((current) => ({
                ...current,
                enabled: event.target.checked,
              }))
            }
            className="mt-1 size-4 accent-primary"
          />
          <span>
            <span className="block text-sm font-semibold text-foreground">
              Offer seller-managed delivery
            </span>
            <span className="mt-1 block text-sm leading-5 text-muted">
              Matching delivery rules are selected automatically during
              checkout. Your contact details are shared with the customer only
              after payment succeeds.
            </span>
          </span>
        </label>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Delivery zones and rates
            </h2>
            <p className="mt-1 text-sm text-muted">
              Narrower city and state zones take priority over a country-wide
              zone. Weight bands use minimum-inclusive, maximum-exclusive
              kilogram ranges and are priced per product line.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setConfig((current) => ({
                ...current,
                zones: [...current.zones, emptyZone()],
              }))
            }
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-border px-4 text-sm font-medium text-foreground transition hover:bg-surface sm:self-auto"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add delivery zone
          </button>
        </div>

        {config.zones.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-background p-8 text-center">
            <p className="text-sm text-muted">
              No delivery zones yet. Add a zone to configure seller-managed
              delivery.
            </p>
          </div>
        ) : (
          config.zones.map((zone, zoneIndex) => (
            <article
              key={zone.id ?? `zone-${zoneIndex}`}
              className="space-y-5 rounded-2xl border border-border bg-background p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-foreground">
                    Delivery zone {zoneIndex + 1}
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    Match the destination country, with optional state and city
                    restrictions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((current) => ({
                      ...current,
                      zones: current.zones.filter(
                        (_, index) => index !== zoneIndex,
                      ),
                    }))
                  }
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border text-muted transition hover:border-tertiary/40 hover:text-tertiary"
                  aria-label={`Remove delivery zone ${zoneIndex + 1}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={zone.is_active}
                  onChange={(event) =>
                    updateZone(zoneIndex, "is_active", event.target.checked)
                  }
                  className="size-4 accent-primary"
                />
                This zone is active
              </label>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className={labelClassName}>
                  Country code (ISO alpha-2)
                  <input
                    className={fieldClassName}
                    value={zone.country_code}
                    maxLength={2}
                    placeholder="GB"
                    autoComplete="country"
                    onChange={(event) =>
                      updateZone(
                        zoneIndex,
                        "country_code",
                        event.target.value.toUpperCase(),
                      )
                    }
                  />
                </label>
                <label className={labelClassName}>
                  State or region (optional)
                  <input
                    className={fieldClassName}
                    value={zone.state ?? ""}
                    autoComplete="address-level1"
                    onChange={(event) =>
                      updateZone(zoneIndex, "state", event.target.value || null)
                    }
                  />
                </label>
                <label className={labelClassName}>
                  City (optional)
                  <input
                    className={fieldClassName}
                    value={zone.city ?? ""}
                    autoComplete="address-level2"
                    onChange={(event) =>
                      updateZone(zoneIndex, "city", event.target.value || null)
                    }
                  />
                </label>
              </div>

              <section className="space-y-3 rounded-xl border border-border p-4">
                <h4 className="text-sm font-semibold text-foreground">
                  Delivery contact for this zone
                </h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={labelClassName}>
                    Contact name
                    <input
                      className={fieldClassName}
                      value={zone.contact_name}
                      autoComplete="name"
                      onChange={(event) =>
                        updateZone(
                          zoneIndex,
                          "contact_name",
                          event.target.value,
                        )
                      }
                    />
                  </label>
                  <label className={labelClassName}>
                    Contact email
                    <input
                      className={fieldClassName}
                      type="email"
                      value={zone.contact_email}
                      autoComplete="email"
                      onChange={(event) =>
                        updateZone(
                          zoneIndex,
                          "contact_email",
                          event.target.value,
                        )
                      }
                    />
                  </label>
                  <label className={labelClassName}>
                    Contact phone
                    <input
                      className={fieldClassName}
                      type="tel"
                      value={zone.contact_phone}
                      autoComplete="tel"
                      onChange={(event) =>
                        updateZone(
                          zoneIndex,
                          "contact_phone",
                          event.target.value,
                        )
                      }
                    />
                  </label>
                  <label className={labelClassName}>
                    Rate currency (ISO 4217)
                    <input
                      className={fieldClassName}
                      value={zone.currency}
                      maxLength={3}
                      placeholder="GBP"
                      onChange={(event) =>
                        updateZone(
                          zoneIndex,
                          "currency",
                          event.target.value.toUpperCase(),
                        )
                      }
                    />
                  </label>
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">
                      Weight bands
                    </h4>
                    <p className="mt-1 text-xs text-muted">
                      Price per kg is applied to each line’s total weight
                      (item weight × quantity).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateZone(zoneIndex, "rates", [
                        ...zone.rates,
                        emptyRate(),
                      ])
                    }
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-foreground hover:bg-surface"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Add band
                  </button>
                </div>

                {zone.rates.map((rate, rateIndex) => (
                  <div
                    key={rate.id ?? `rate-${zoneIndex}-${rateIndex}`}
                    className="grid gap-3 rounded-xl border border-border bg-surface/40 p-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
                  >
                    <label className={labelClassName}>
                      Min kg (inclusive)
                      <input
                        className={fieldClassName}
                        type="number"
                        min="0"
                        step="0.001"
                        value={rate.min_weight_kg}
                        onChange={(event) =>
                          updateRate(zoneIndex, rateIndex, {
                            min_weight_kg: Number(event.target.value),
                          })
                        }
                      />
                    </label>
                    <label className={labelClassName}>
                      Max kg (exclusive)
                      <input
                        className={fieldClassName}
                        type="number"
                        min="0"
                        step="0.001"
                        placeholder="No limit"
                        value={rate.max_weight_kg ?? ""}
                        onChange={(event) =>
                          updateRate(zoneIndex, rateIndex, {
                            max_weight_kg:
                              event.target.value === ""
                                ? null
                                : Number(event.target.value),
                          })
                        }
                      />
                    </label>
                    <label className={labelClassName}>
                      Price / kg
                      <input
                        className={fieldClassName}
                        type="number"
                        min="0"
                        step="0.0001"
                        value={rate.price_per_kg}
                        onChange={(event) =>
                          updateRate(zoneIndex, rateIndex, {
                            price_per_kg: Number(event.target.value),
                          })
                        }
                      />
                    </label>
                    <label className={labelClassName}>
                      Min days
                      <input
                        className={fieldClassName}
                        type="number"
                        min="0"
                        max="365"
                        value={rate.estimated_min_days}
                        onChange={(event) =>
                          updateRate(zoneIndex, rateIndex, {
                            estimated_min_days: Number(event.target.value),
                          })
                        }
                      />
                    </label>
                    <label className={labelClassName}>
                      Max days
                      <input
                        className={fieldClassName}
                        type="number"
                        min="0"
                        max="365"
                        value={rate.estimated_max_days}
                        onChange={(event) =>
                          updateRate(zoneIndex, rateIndex, {
                            estimated_max_days: Number(event.target.value),
                          })
                        }
                      />
                    </label>
                    <button
                      type="button"
                      disabled={zone.rates.length <= 1}
                      onClick={() =>
                        updateZone(
                          zoneIndex,
                          "rates",
                          zone.rates.filter((_, index) => index !== rateIndex),
                        )
                      }
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-3 text-sm text-muted transition hover:text-tertiary disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label={`Remove weight band ${rateIndex + 1}`}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      <span className="lg:hidden">Remove band</span>
                    </button>
                  </div>
                ))}
              </section>
            </article>
          ))
        )}
      </section>
    </main>
  );
}