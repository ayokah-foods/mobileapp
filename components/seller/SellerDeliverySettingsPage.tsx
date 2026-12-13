"use client";

import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { LoaderCircle, Plus, Save, Trash2, Truck } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import {
  GooglePlaceAutocomplete,
  type GooglePlaceAddress,
} from "@/components/common/GooglePlaceAutocomplete";
import { TextInput } from "@/components/common/TextInput";
import { PhoneInputGroup } from "@/components/common/PhoneInputGroup";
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
  postal_code: null,
  place_id: null,
  contact_name: "",
  contact_email: "",
  contact_phone: "",
  is_active: true,
  rates: [emptyRate()],
});

interface FulfillmentValidationError {
  field: string;
  message: string;
}

function isValidPrecision(value: number, maxDigits: number, scale: number) {
  const numberText = Math.abs(value).toString();
  if (numberText.includes("e")) return false;
  const [whole = "", fraction = ""] = numberText.split(".");
  const significantWholeDigits = whole.replace(/^0+/, "").length;
  return (
    fraction.length <= scale &&
    significantWholeDigits <= maxDigits - scale &&
    significantWholeDigits + fraction.length <= maxDigits
  );
}

function validateConfig(
  config: SellerFulfillmentConfig,
): FulfillmentValidationError[] {
  const errors: FulfillmentValidationError[] = [];
  const addError = (field: string, message: string) => {
    errors.push({ field, message });
  };
  const locations = new Set<string>();

  if (config.enabled && !config.zones.some((zone) => zone.is_active)) {
    addError(
      "enabled",
      "Add at least one active delivery zone before enabling delivery.",
    );
  }

  config.zones.forEach((zone, zoneIndex) => {
    const base = `zones.${zoneIndex}`;
    const countryCode = zone.country_code.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(countryCode)) {
      addError(
        `${base}.country_code`,
        "Enter a valid two-letter country code.",
      );
    }
    if (!zone.place_id) {
      addError(
        `${base}.country_code`,
        "Choose a Google Maps delivery location for this zone.",
      );
    }
    if (zone.city?.trim() && !zone.state?.trim()) {
      addError(
        `${base}.state`,
        "State or region is required when a city is specified.",
      );
    }
    if ((zone.city?.trim().length ?? 0) > 100) {
      addError(`${base}.city`, "City must be 100 characters or fewer.");
    }
    if ((zone.state?.trim().length ?? 0) > 100) {
      addError(
        `${base}.state`,
        "State or region must be 100 characters or fewer.",
      );
    }
    if (
      zone.contact_name.trim().length < 2 ||
      zone.contact_name.trim().length > 150
    ) {
      addError(
        `${base}.contact_name`,
        "Contact name must be 2–150 characters.",
      );
    }
    const email = zone.contact_email.trim();
    if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      addError(
        `${base}.contact_email`,
        "Enter a valid contact email (up to 255 characters).",
      );
    }
    const phone = zone.contact_phone.trim();
    if (
      phone.length < 5 ||
      phone.length > 30 ||
      !/^[+()\d.\-\s]+$/.test(phone) ||
      phone.replace(/\D/g, "").length < 5
    ) {
      addError(
        `${base}.contact_phone`,
        "Enter a valid phone number (5–30 characters).",
      );
    }

    const locationKey = [
      countryCode,
      (zone.state ?? "").trim().toLocaleLowerCase(),
      (zone.city ?? "").trim().toLocaleLowerCase(),
    ].join("|");
    if (locations.has(locationKey)) {
      addError(
        `${base}.country_code`,
        "This delivery location duplicates another zone.",
      );
    }
    locations.add(locationKey);

    if (!zone.rates.length) {
      addError(`${base}.rates`, "Add at least one weight band to each zone.");
      return;
    }

    const rangesAreValid = zone.rates.every((rate, rateIndex) => {
      const rateBase = `${base}.rates.${rateIndex}`;
      let valid = true;
      if (
        !Number.isFinite(rate.min_weight_kg) ||
        rate.min_weight_kg < 0 ||
        !isValidPrecision(rate.min_weight_kg, 8, 3)
      ) {
        addError(
          `${rateBase}.min_weight_kg`,
          "Minimum weight must be non-negative with up to 3 decimals.",
        );
        valid = false;
      }
      if (
        rate.max_weight_kg !== null &&
        (!Number.isFinite(rate.max_weight_kg) ||
          rate.max_weight_kg <= rate.min_weight_kg ||
          !isValidPrecision(rate.max_weight_kg, 8, 3))
      ) {
        addError(
          `${rateBase}.max_weight_kg`,
          "Maximum weight must be greater than minimum, with up to 3 decimals.",
        );
        valid = false;
      }
      if (
        !Number.isFinite(rate.price_per_kg) ||
        rate.price_per_kg < 0 ||
        !isValidPrecision(rate.price_per_kg, 12, 4)
      ) {
        addError(
          `${rateBase}.price_per_kg`,
          "Price must be non-negative with up to 4 decimals.",
        );
        valid = false;
      }
      if (
        !Number.isInteger(rate.estimated_min_days) ||
        rate.estimated_min_days < 0 ||
        rate.estimated_min_days > 365
      ) {
        addError(
          `${rateBase}.estimated_min_days`,
          "Enter a whole number from 0 to 365.",
        );
        valid = false;
      }
      if (
        !Number.isInteger(rate.estimated_max_days) ||
        rate.estimated_max_days < rate.estimated_min_days ||
        rate.estimated_max_days > 365
      ) {
        addError(
          `${rateBase}.estimated_max_days`,
          "Maximum days must be a whole number at or above the minimum, up to 365.",
        );
        valid = false;
      }
      return valid;
    });

    if (rangesAreValid) {
      const sortedRates = [...zone.rates].sort(
        (left, right) => left.min_weight_kg - right.min_weight_kg,
      );
      for (let index = 1; index < sortedRates.length; index += 1) {
        const previous = sortedRates[index - 1];
        const current = sortedRates[index];
        if (
          previous.max_weight_kg === null ||
          current.min_weight_kg < previous.max_weight_kg
        ) {
          addError(`${base}.rates`, "Weight bands must not overlap.");
          break;
        }
      }
    }
  });

  return errors;
}

function getSaveErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item: unknown) => {
          if (typeof item !== "object" || item === null || !("msg" in item)) {
            return null;
          }
          const message = item.msg;
          const location =
            "loc" in item && Array.isArray(item.loc)
              ? item.loc.filter(
                  (part): part is string => typeof part === "string",
                )
              : [];
          if (typeof message !== "string") return null;
          return location.length
            ? `${location.join(".")}: ${message}`
            : message;
        })
        .filter((message): message is string => Boolean(message));
      if (messages.length) return messages.join(". ");
    }
    if (error.message) return error.message;
  }
  if (error instanceof Error) return error.message;
  return "Could not save your delivery settings. Please try again.";
}

export default function SellerDeliverySettingsPage() {
  const [config, setConfig] = useState<SellerFulfillmentConfig>({
    enabled: false,
    currency: "",
    zones: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<
    FulfillmentValidationError[]
  >([]);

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
      setValidationErrors([]);
      setError(null);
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
    setValidationErrors([]);
    setError(null);
    setConfig((current) => ({
      ...current,
      zones: current.zones.map((zone, currentZoneIndex) =>
        currentZoneIndex === zoneIndex
          ? {
              ...zone,
              rates: zone.rates.map((rate, currentRateIndex) =>
                currentRateIndex === rateIndex ? { ...rate, ...updates } : rate,
              ),
            }
          : zone,
      ),
    }));
  };

  const updateZoneLocation = (
    index: number,
    address: GooglePlaceAddress | null,
  ) => {
    setValidationErrors([]);
    setError(null);
    setConfig((current) => ({
      ...current,
      zones: current.zones.map((zone, zoneIndex) =>
        zoneIndex === index
          ? {
              ...zone,
              country_code: address?.country_code ?? "",
              state: address?.state || null,
              city: address?.city || null,
              postal_code: address?.postal_code || null,
              place_id: address?.place_id ?? null,
            }
          : zone,
      ),
    }));
  };

  const handleSave = async () => {
    const errors = validateConfig(config);
    setValidationErrors(errors);
    if (errors.length) {
      setError("Correct the highlighted delivery settings before saving.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const savedConfig = await saveSellerFulfillmentConfig(config);
      setConfig(savedConfig);
      toast.success("Self-fulfilment settings saved.");
    } catch (saveError: unknown) {
      console.error("Could not save self-fulfilment settings.", saveError);
      const message = getSaveErrorMessage(saveError);
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const getFieldError = (field: string) =>
    validationErrors.find((entry) => entry.field === field)?.message;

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
    <main className="mx-auto w-full max-w-screen-2xl space-y-6">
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
              Set zones, weight rates, delivery times, and post-payment contact,
              else it fall back to platform couriers.
            </p>
          </div>
        </div>
        <Button
          type="button"
          onClick={handleSave}
          loading={saving}
          className="px-5"
        >
          <Save className="size-4" aria-hidden="true" />
          {saving ? "Saving…" : "Save"}
        </Button>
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
        <Checkbox
          checked={config.enabled}
          onChange={(event) => {
            setValidationErrors([]);
            setError(null);
            setConfig((current) => ({
              ...current,
              enabled: event.target.checked,
            }));
          }}
          label="Offer seller-managed delivery"
          description="Matching delivery rules are selected automatically during checkout. Your contact details are shared with the customer only after payment succeeds."
          error={getFieldError("enabled")}
        />
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Delivery zones and rates
            </h2>
            <p className="mt-1 text-sm text-muted">
              Narrower city and state zones take priority over a country-wide
              zone.
            </p>
          </div>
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
                <Button
                  type="button"
                  onClick={() => {
                    if (
                      !window.confirm(
                        `Remove delivery zone ${zoneIndex + 1}? Save settings to apply this change.`,
                      )
                    ) {
                      return;
                    }
                    setValidationErrors([]);
                    setError(null);
                    setConfig((current) => ({
                      ...current,
                      zones: current.zones.filter(
                        (_, index) => index !== zoneIndex,
                      ),
                    }));
                  }}
                  variant="ghost"
                  className="size-10 shrink-0 px-0 text-muted hover:text-tertiary"
                  aria-label={`Remove delivery zone ${zoneIndex + 1}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>

              <Checkbox
                checked={zone.is_active}
                onChange={(event) =>
                  updateZone(zoneIndex, "is_active", event.target.checked)
                }
                label="This zone is active"
              />

              <GooglePlaceAutocomplete
                label="Delivery country, state, or city"
                value={[zone.city, zone.state, zone.country_code]
                  .filter(Boolean)
                  .join(", ")}
                placeholder="Search for a country, state, or city"
                mode="location"
                error={
                  getFieldError(`zones.${zoneIndex}.country_code`) ??
                  getFieldError(`zones.${zoneIndex}.state`) ??
                  getFieldError(`zones.${zoneIndex}.city`)
                }
                onPlaceSelected={(address) =>
                  updateZoneLocation(zoneIndex, address)
                }
              />
              <section className="space-y-3 rounded-xl border border-border p-4">
                <h4 className="text-sm font-semibold text-foreground">
                  Delivery contact for this zone
                </h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextInput
                    label="City"
                    readOnly
                    value={zone.city ?? ""}
                    autoComplete="address-level2"
                    error={getFieldError(`zones.${zoneIndex}.city`)}
                    onChange={(event) =>
                      updateZone(
                        zoneIndex,
                        "city",
                        event.target.value.trim() || null,
                      )
                    }
                  />
                  <TextInput
                    readOnly
                    label="State / region"
                    value={zone.state ?? ""}
                    autoComplete="address-level1"
                    error={getFieldError(`zones.${zoneIndex}.state`)}
                    onChange={(event) =>
                      updateZone(
                        zoneIndex,
                        "state",
                        event.target.value.trim() || null,
                      )
                    }
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextInput
                    label="Contact name"
                    value={zone.contact_name}
                    autoComplete="name"
                    error={getFieldError(`zones.${zoneIndex}.contact_name`)}
                    onChange={(event) =>
                      updateZone(zoneIndex, "contact_name", event.target.value)
                    }
                  />
                  <TextInput
                    label="Contact email"
                    type="email"
                    value={zone.contact_email}
                    autoComplete="email"
                    error={getFieldError(`zones.${zoneIndex}.contact_email`)}
                    onChange={(event) =>
                      updateZone(zoneIndex, "contact_email", event.target.value)
                    }
                  />
                  <PhoneInputGroup
                    label="Contact phone"
                    value={zone.contact_phone}
                    preferredCountryCode={zone.country_code}
                    error={getFieldError(`zones.${zoneIndex}.contact_phone`)}
                    onChange={(value) =>
                      updateZone(zoneIndex, "contact_phone", value)
                    }
                  />
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">
                      Weight bands
                    </h4>
                    <p className="mt-1 text-xs text-muted">
                      Price per kg is applied to each line’s total weight (item
                      weight × quantity).
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      updateZone(zoneIndex, "rates", [
                        ...zone.rates,
                        emptyRate(),
                      ])
                    }
                    className="min-h-9 px-3 text-xs"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Add band
                  </Button>
                </div>

                {getFieldError(`zones.${zoneIndex}.rates`) && (
                  <p role="alert" className="text-xs font-medium text-tertiary">
                    {getFieldError(`zones.${zoneIndex}.rates`)}
                  </p>
                )}
                {zone.rates.map((rate, rateIndex) => (
                  <div
                    key={rate.id ?? `rate-${zoneIndex}-${rateIndex}`}
                    className="grid gap-3 rounded-xl border border-border bg-surface/40 p-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
                  >
                    <TextInput
                      label="Min kg (inclusive)"
                      type="number"
                      min="0"
                      step="0.001"
                      value={rate.min_weight_kg}
                      error={getFieldError(
                        `zones.${zoneIndex}.rates.${rateIndex}.min_weight_kg`,
                      )}
                      onChange={(event) =>
                        updateRate(zoneIndex, rateIndex, {
                          min_weight_kg: Number(event.target.value),
                        })
                      }
                    />
                    <TextInput
                      label="Max kg (exclusive)"
                      type="number"
                      min="0"
                      step="0.001"
                      placeholder="No limit"
                      value={rate.max_weight_kg ?? ""}
                      error={getFieldError(
                        `zones.${zoneIndex}.rates.${rateIndex}.max_weight_kg`,
                      )}
                      onChange={(event) =>
                        updateRate(zoneIndex, rateIndex, {
                          max_weight_kg:
                            event.target.value === ""
                              ? null
                              : Number(event.target.value),
                        })
                      }
                    />
                    <TextInput
                      label="Price / kg"
                      type="number"
                      min="0"
                      step="0.0001"
                      value={rate.price_per_kg}
                      error={getFieldError(
                        `zones.${zoneIndex}.rates.${rateIndex}.price_per_kg`,
                      )}
                      onChange={(event) =>
                        updateRate(zoneIndex, rateIndex, {
                          price_per_kg: Number(event.target.value),
                        })
                      }
                    />
                    <TextInput
                      label="Min days"
                      type="number"
                      min="0"
                      max="365"
                      step="1"
                      value={rate.estimated_min_days}
                      error={getFieldError(
                        `zones.${zoneIndex}.rates.${rateIndex}.estimated_min_days`,
                      )}
                      onChange={(event) =>
                        updateRate(zoneIndex, rateIndex, {
                          estimated_min_days: Number(event.target.value),
                        })
                      }
                    />
                    <TextInput
                      label="Max days"
                      type="number"
                      min="0"
                      max="365"
                      step="1"
                      value={rate.estimated_max_days}
                      error={getFieldError(
                        `zones.${zoneIndex}.rates.${rateIndex}.estimated_max_days`,
                      )}
                      onChange={(event) =>
                        updateRate(zoneIndex, rateIndex, {
                          estimated_max_days: Number(event.target.value),
                        })
                      }
                    />
                    <Button
                      type="button"
                      disabled={zone.rates.length <= 1}
                      onClick={() =>
                        updateZone(
                          zoneIndex,
                          "rates",
                          zone.rates.filter((_, index) => index !== rateIndex),
                        )
                      }
                      variant="ghost"
                      className="min-h-11 px-3 text-sm text-muted hover:text-tertiary"
                      aria-label={`Remove weight band ${rateIndex + 1}`}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      <span className="lg:hidden">Remove band</span>
                    </Button>
                  </div>
                ))}
              </section>
            </article>
          ))
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            onClick={() => {
              setValidationErrors([]);
              setError(null);
              setConfig((current) => ({
                ...current,
                zones: [...current.zones, emptyZone()],
              }));
            }}
            variant="outline"
            className="flex min-h-11 w-full items-center justify-center gap-2 sm:w-auto"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add delivery zone
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            loading={saving}
            className="min-h-11 w-full px-5 sm:w-auto"
          >
            <Save className="size-4" aria-hidden="true" />
            {saving ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </section>
    </main>
  );
}
