/// <reference types="@types/google.maps" />
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { fetchCountries } from "@/services/countries";

export interface GooglePlaceAddress {
  place_id: string;
  address_line: string;
  city: string;
  state: string;
  country: string;
  country_code: string;
  postal_code: string;
}

interface GooglePlaceAutocompleteProps {
  label: string;
  value?: string;
  placeholder?: string;
  mode?: "address" | "location";
  error?: string;
  onPlaceSelected: (address: GooglePlaceAddress | null) => void;
  onQueryChange?: (value: string) => void;
}

const GOOGLE_SCRIPT_ID = "google-maps-places";
const GOOGLE_MAPS_API_KEY =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? "";

let supportedRegionCodesPromise: Promise<string[]> | null = null;

function getSupportedRegionCodes(): Promise<string[]> {
  if (!supportedRegionCodesPromise) {
    supportedRegionCodesPromise = fetchCountries()
      .then((countries) =>
        countries
          .filter((country) => country.is_active)
          .map((country) => country.code.toLowerCase()),
      )
      .then((codes) => {
        if (codes.length === 0 || codes.length > 15) {
          throw new Error(
            "Google Places requires between 1 and 15 active platform countries.",
          );
        }
        return codes;
      })
      .catch((error: unknown) => {
        supportedRegionCodesPromise = null;
        throw error;
      });
  }
  return supportedRegionCodesPromise;
}

async function waitForGoogleMapsImportLibrary() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (!window.google?.maps?.importLibrary) {
      await new Promise((resolve) => window.setTimeout(resolve, 100));
      continue;
    }
    return;
  }
  throw new Error(
    "Google Maps loaded without the Places library. Check the Maps JavaScript API configuration.",
  );
}

function readAddressComponent(
  components: google.maps.places.AddressComponent[],
  types: string[],
): google.maps.places.AddressComponent | undefined {
  for (const type of types) {
    const component = components.find((entry) => entry.types.includes(type));
    if (component) return component;
  }
  return undefined;
}

export function GooglePlaceAutocomplete({
  label,
  value = "",
  placeholder = "Search for an address or place",
  mode = "address",
  error,
  onPlaceSelected,
  onQueryChange,
}: GooglePlaceAutocompleteProps) {
  const widgetContainer = useRef<HTMLDivElement>(null);
  const onPlaceSelectedRef = useRef(onPlaceSelected);
  const onQueryChangeRef = useRef(onQueryChange);
  const initialValue = useRef(value);
  const cleanupWidget = useRef<(() => void) | null>(null);
  const mounted = useRef(false);
  const initializingWidget = useRef(false);
  const [widgetError, setWidgetError] = useState<string | null>(
    GOOGLE_MAPS_API_KEY
      ? null
      : "Google Places is not configured. Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to the mobile app environment.",
  );
  const [loading, setLoading] = useState(Boolean(GOOGLE_MAPS_API_KEY));

  useEffect(() => {
    onPlaceSelectedRef.current = onPlaceSelected;
    onQueryChangeRef.current = onQueryChange;
  }, [onPlaceSelected, onQueryChange]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      cleanupWidget.current?.();
      cleanupWidget.current = null;
    };
  }, []);

  const initializeWidget = useCallback(async () => {
    if (
      !widgetContainer.current ||
      cleanupWidget.current ||
      initializingWidget.current
    ) {
      return;
    }

    initializingWidget.current = true;
    setLoading(true);
    setWidgetError(null);
    try {
      await waitForGoogleMapsImportLibrary();
      const [regionCodes, placesLibrary] = await Promise.all([
        getSupportedRegionCodes(),
        window.google.maps.importLibrary("places"),
      ]);
      if (!mounted.current || !widgetContainer.current) return;
      const widget = new placesLibrary.PlaceAutocompleteElement({
        includedRegionCodes: regionCodes,
        ...(mode === "location" ? { includedPrimaryTypes: ["(regions)"] } : {}),
      });
      widget.value = initialValue.current;
      widget.placeholder = placeholder;
      widget.description = `${label}. Choose a Google Maps suggestion to confirm the location.`;
      widget.setAttribute("aria-label", label);
      widget.requestedLanguage = "en";
      widget.style.width = "100%";
      widget.style.minHeight = "3rem";
      widget.style.border = "1px solid var(--border)";
      widget.style.borderRadius = "0.75rem";
      widget.style.backgroundColor = "var(--background)";
      widget.style.color = "var(--foreground)";
      widget.style.fontFamily = "inherit";
      widget.style.fontSize = "16px";

      let selectedQuery = initialValue.current;
      let active = true;
      const handleInput = () => {
        const query = widget.value.trim();
        if (query !== selectedQuery) {
          selectedQuery = "";
          onPlaceSelectedRef.current(null);
          onQueryChangeRef.current?.(widget.value);
          setWidgetError(
            query
              ? "Select a Google Maps suggestion to confirm this location."
              : null,
          );
        }
      };
      const handleSelect = (event: Event) => {
        void (async () => {
          setWidgetError(null);
          try {
            const selectionEvent =
              event as google.maps.places.PlacePredictionSelectEvent;
            const place = selectionEvent.placePrediction.toPlace();
            await place.fetchFields({
              fields: ["addressComponents", "formattedAddress", "id"],
            });
            if (!active || !mounted.current) return;

            const components = place.addressComponents ?? [];
            const country = readAddressComponent(components, ["country"]);
            if (!place.id || !country?.shortText || !country.longText) {
              throw new Error(
                "Choose a Google Maps result that includes a recognized country.",
              );
            }

            const getLongName = (types: string[]) =>
              readAddressComponent(components, types)?.longText ?? "";
            const streetNumber = getLongName(["street_number"]);
            const route = getLongName(["route"]);
            const addressLine =
              [streetNumber, route].filter(Boolean).join(" ") ||
              place.formattedAddress ||
              "";
            const selectedAddress: GooglePlaceAddress = {
              place_id: place.id,
              address_line: addressLine,
              city: getLongName([
                "locality",
                "postal_town",
                "sublocality_level_1",
                "administrative_area_level_2",
              ]),
              state: getLongName(["administrative_area_level_1"]),
              country: country.longText,
              country_code: country.shortText.toUpperCase(),
              postal_code: getLongName(["postal_code"]),
            };

            if (
              selectedAddress.address_line.length > 255 ||
              selectedAddress.city.length > 100 ||
              selectedAddress.state.length > 100 ||
              selectedAddress.country.length > 100 ||
              selectedAddress.postal_code.length > 20
            ) {
              throw new Error(
                "The selected Google Maps address exceeds the supported field lengths.",
              );
            }

            selectedQuery = widget.value.trim();
            onPlaceSelectedRef.current(selectedAddress);
            onQueryChangeRef.current?.(selectedAddress.address_line);
          } catch (selectionError) {
            console.error(
              "Could not read the selected Google Place.",
              selectionError,
            );
            setWidgetError(
              selectionError instanceof Error
                ? selectionError.message
                : "We could not read that Google Maps result. Please choose another.",
            );
            onPlaceSelectedRef.current(null);
            onQueryChangeRef.current?.(widget.value);
          }
        })();
      };
      const handleGoogleError = () => {
        setWidgetError(
          "Google Places could not find suggestions. Check the API key and Places API (New) configuration.",
        );
      };

      widget.addEventListener("input", handleInput);
      widget.addEventListener("gmp-select", handleSelect);
      widget.addEventListener("gmp-error", handleGoogleError);
      widgetContainer.current.replaceChildren(widget);
      setLoading(false);

      cleanupWidget.current = () => {
        active = false;
        widget.removeEventListener("input", handleInput);
        widget.removeEventListener("gmp-select", handleSelect);
        widget.removeEventListener("gmp-error", handleGoogleError);
      };
    } catch (initializationError) {
      if (!mounted.current) return;
      console.error(
        "Could not initialize Google Places autocomplete.",
        initializationError,
      );
      setLoading(false);
      setWidgetError(
        initializationError instanceof Error
          ? initializationError.message
          : "Google Places could not be initialized. Please try again.",
      );
    } finally {
      initializingWidget.current = false;
    }
  }, [label, mode, placeholder]);

  useEffect(() => {
    if (!window.google?.maps?.importLibrary) return;
    const timer = window.setTimeout(() => void initializeWidget(), 0);
    return () => window.clearTimeout(timer);
  }, [initializeWidget]);

  const handleScriptError = useCallback(() => {
    setLoading(false);
    setWidgetError(
      "Google Maps could not be loaded. Check the API key and network connection.",
    );
  }, []);

  const hasSelectionError = Boolean(error || widgetError);
  const helpText =
    error ??
    widgetError ??
    "Type an address or place and pick a Google Maps suggestion to confirm.";
  return (
    <fieldset className="w-full space-y-1.5">
      <legend className="text-sm font-medium text-foreground">{label}</legend>
      <div
        ref={widgetContainer}
        className="min-h-12 w-full rounded-xl focus-within:ring-2 focus-within:ring-primary/20"
      />
      {loading && (
        <p className="text-xs text-muted" role="status">
          Loading Google address search…
        </p>
      )}
      <p
        className={`text-xs ${
          hasSelectionError ? "font-medium text-tertiary" : "text-muted"
        }`}
        role={hasSelectionError ? "alert" : undefined}
        aria-live="polite"
      >
        {helpText}
      </p>
      {GOOGLE_MAPS_API_KEY && (
        <Script
          id={GOOGLE_SCRIPT_ID}
          src={`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
            GOOGLE_MAPS_API_KEY,
          )}&v=weekly&loading=async`}
          strategy="afterInteractive"
          onReady={() => void initializeWidget()}
          onError={handleScriptError}
        />
      )}
    </fieldset>
  );
}
