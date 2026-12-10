"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { InputGroup } from "@/components/common/InputGroup";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import { getAuthSession } from "@/services/authSession";
import {
  FALLBACK_COUNTRY,
  fetchDeviceCountryCode,
  fetchCountries,
  type Country,
} from "@/services/countries";

interface PhoneInputGroupProps {
  label?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  onCountryChange?: (country: Country) => void;
  preferredCountryCode?: string | null;
  autoComplete?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  helperText?: string;
  preferDeviceCountry?: boolean;
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function countryFromPhone(
  countries: Country[],
  value: string,
): Country | undefined {
  if (!value.startsWith("+")) return undefined;
  return [...countries]
    .sort((first, second) => second.dial_code.length - first.dial_code.length)
    .find((country) => value.startsWith(country.dial_code));
}

function deviceCountryCode(): string {
  if (typeof navigator === "undefined") return "";
  for (const language of navigator.languages ?? [navigator.language]) {
    try {
      return (
        new Intl.Locale(language).maximize().region?.toUpperCase() ?? ""
      );
    } catch {
      const region = language.split("-")[1];
      if (region) return region.toUpperCase();
    }
  }
  return "";
}

export function PhoneInputGroup({
  label = "Phone number",
  name,
  value,
  onChange,
  onCountryChange,
  preferredCountryCode,
  autoComplete = "tel-national",
  disabled = false,
  required = false,
  error,
  helperText,
  preferDeviceCountry = false,
}: PhoneInputGroupProps) {
  const [countries, setCountries] = useState<Country[]>([FALLBACK_COUNTRY]);
  const [selection, setSelection] = useState({
    code: FALLBACK_COUNTRY.code,
    preferredCode: preferredCountryCode?.trim().toUpperCase() ?? "",
  });
  const initialPreferredCountryCode = useRef(preferredCountryCode);
  const initialPreferDeviceCountry = useRef(preferDeviceCountry);
  const initialPhoneValue = useRef(value);
  const userSelectedCountry = useRef(false);
  const preferredCode =
    preferredCountryCode?.trim().toUpperCase() ?? "";
  const phoneCountry = countryFromPhone(countries, value);
  const selectedCountry = useMemo(
    () => {
      const selectedCode =
        phoneCountry?.code ??
        (preferDeviceCountry
          ? selection.code
          : selection.preferredCode === preferredCode
            ? selection.code
            : preferredCode);
      return (
        countries.find((country) => country.code === selectedCode) ??
        countries.find((country) => country.code === selection.code) ??
        FALLBACK_COUNTRY
      );
    },
    [countries, phoneCountry, preferDeviceCountry, preferredCode, selection],
  );

  useEffect(() => {
    let active = true;
    const detectedCountryPromise = initialPreferDeviceCountry.current
      ? fetchDeviceCountryCode().catch((loadError: unknown) => {
          console.warn("Could not detect the phone country from IP.", loadError);
          return null;
        })
      : Promise.resolve(null);

    void Promise.all([
      fetchCountries().then((result) =>
        result.filter((country) => country.is_active),
      ),
      getAuthSession().catch(() => null),
    ])
      .then(([loadedCountries, session]) => {
        if (!active) return;
        const availableCountries = loadedCountries.length
          ? loadedCountries
          : [FALLBACK_COUNTRY];
        setCountries(availableCountries);

        const phoneCountry = countryFromPhone(
          availableCountries,
          initialPhoneValue.current,
        );
        const countryPreferences = initialPreferDeviceCountry.current
          ? [
              phoneCountry?.code,
              initialPreferredCountryCode.current,
              session?.country_code,
              deviceCountryCode(),
              FALLBACK_COUNTRY.code,
            ]
          : [
              initialPreferredCountryCode.current,
              phoneCountry?.code,
              session?.country_code,
              deviceCountryCode(),
              FALLBACK_COUNTRY.code,
            ];
        const preferredCode = countryPreferences
          .map((code) => code?.trim().toUpperCase() ?? "")
          .find(
            (code) =>
              code &&
              availableCountries.some((country) => country.code === code),
          );
        setSelection({
          code: preferredCode ?? FALLBACK_COUNTRY.code,
          preferredCode:
            initialPreferredCountryCode.current?.trim().toUpperCase() ?? "",
        });

        if (initialPreferDeviceCountry.current && !phoneCountry) {
          void detectedCountryPromise.then((detectedCountryCode) => {
            if (!active || !detectedCountryCode || userSelectedCountry.current) {
              return;
            }
            const detectedCountry = availableCountries.find(
              (country) => country.code === detectedCountryCode,
            );
            if (detectedCountry) {
              setSelection({
                code: detectedCountry.code,
                preferredCode:
                  initialPreferredCountryCode.current?.trim().toUpperCase() ??
                  "",
              });
            }
          });
        }
      })
      .catch((loadError: unknown) => {
        console.error("Could not load phone country metadata.", loadError);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    onCountryChange?.(selectedCountry);
  }, [onCountryChange, selectedCountry]);

  const nationalNumber = useMemo(() => {
    if (!value) return "";
    const digits = digitsOnly(
      value.startsWith(selectedCountry.dial_code)
        ? value.slice(selectedCountry.dial_code.length)
        : value,
    );
    const withoutTrunkPrefix =
      digits.length > selectedCountry.phone_digits &&
      digits.startsWith("0")
        ? digits.slice(1)
        : digits;
    return withoutTrunkPrefix.slice(0, selectedCountry.phone_digits);
  }, [selectedCountry, value]);

  const changeCountry = (nextCode: string) => {
    const nextCountry =
      countries.find((country) => country.code === nextCode) ??
      FALLBACK_COUNTRY;
    if (nextCountry.code !== selection.code) {
      userSelectedCountry.current = true;
    }
    setSelection({ code: nextCountry.code, preferredCode });
    onCountryChange?.(nextCountry);
    onChange(
      nationalNumber ? `${nextCountry.dial_code}${nationalNumber}` : "",
    );
  };

  return (
    <>
      <InputGroup
        label={label}
        overflowVisible
        helperText={
          error ? (
            <p role="alert" className="text-xs font-medium text-tertiary">
              {error}
            </p>
          ) : helperText ? (
            <p className="text-xs text-muted">{helperText}</p>
          ) : undefined
        }
      >
        <div className="w-36 flex-none border-r border-border">
          <SelectDropdown
            aria-label="Country calling code"
            value={selectedCountry.code}
            onChange={(event) => changeCountry(event.target.value)}
            options={countries.map((country) => ({
              value: country.code,
              label: `${country.flag ? `${country.flag} ` : ""}${country.code}`,
            }))}

            disabled={disabled}
            containerClassName="relative z-20 h-full"
            className="min-h-12! rounded-l-xl! rounded-r-none! border-0! bg-transparent! pl-3! pr-8! focus:border-transparent! focus:ring-0!"
          />
        </div>
        <TextInput
          aria-label={`${label}, without country calling code`}
          type="tel"
          autoComplete={autoComplete}
          inputMode="numeric"
          required={required}
          disabled={disabled}
          value={nationalNumber}
          maxLength={selectedCountry.phone_digits}
          minLength={selectedCountry.phone_digits}
          pattern={`[0-9]{${selectedCountry.phone_digits}}`}
          placeholder={selectedCountry.phone_placeholder ?? "Phone number"}
          onChange={(event) => {
            const digits = digitsOnly(event.target.value);
            const normalized = (
              digits.startsWith("0") && digits.length > 1
                ? digits.slice(1)
                : digits
            ).slice(0, selectedCountry.phone_digits);
            onChange(
              normalized
                ? `${selectedCountry.dial_code}${normalized}`
                : "",
            );
          }}
          aria-invalid={Boolean(error)}
          containerClassName="min-w-0 flex-1"
          className="min-h-12! rounded-none! border-0! bg-transparent! pr-3.5! focus:border-transparent! focus:ring-0!"
        />
        {name && <input type="hidden" name={name} value={value} />}
      </InputGroup>
    </>
  );
}
