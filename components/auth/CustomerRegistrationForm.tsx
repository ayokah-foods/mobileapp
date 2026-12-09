"use client";

import { useState } from "react";
import Link from "next/link";
import { Checkbox } from "@/components/common/Checkbox";
import { PhoneInputGroup } from "@/components/common/PhoneInputGroup";
import { SocialAuthButtons } from "@/components/auth/SocialAuthButtons";
import { FALLBACK_COUNTRY, type Country } from "@/services/countries";

export function CustomerRegistrationForm() {
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [phoneCountry, setPhoneCountry] = useState<Country>(FALLBACK_COUNTRY);
  const [phoneNumber, setPhoneNumber] = useState("");

  const nationalNumber = phoneNumber.startsWith(phoneCountry.dial_code)
    ? phoneNumber.slice(phoneCountry.dial_code.length).replace(/\D/g, "")
    : "";
  const phoneIsValid =
    nationalNumber.length === phoneCountry.phone_digits &&
    /^\d+$/.test(nationalNumber);

  return (
    <section className="space-y-6" aria-labelledby="customer-register-heading">
      <header>

        <h1
          id="customer-register-heading"
          className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground"
        >
          Discover Àyòkáh
        </h1>
        <p className="mt-1 text-sm text-muted">
          Shop and save your favourites.
        </p>
      </header>

      <div className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-7">
        <div className="mb-5 space-y-2">
          <PhoneInputGroup
            label="Phone number"
            name="phone"
            value={phoneNumber}
            onChange={setPhoneNumber}
            onCountryChange={setPhoneCountry}
            autoComplete="tel"
            required
            error={
              phoneNumber && !phoneIsValid
                ? "Enter a valid phone number for the selected country."
                : undefined
            }
          />
        </div>
        <div className="mb-5">
          <Checkbox
            checked={acceptedTerms}
            onChange={(event) => setAcceptedTerms(event.target.checked)}
            label={
              <span className="text-xs leading-5 text-muted">
                I agree to the{" "}
                <a
                  href="https://ayokah.co.uk/terms"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary underline underline-offset-2"
                >
                  Terms
                </a>{" "}
                and{" "}
                <a
                  href="https://ayokah.co.uk/privacy"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary underline underline-offset-2"
                >
                  Privacy Policy
                </a>
                .
              </span>
            }
          />
        </div>

        <SocialAuthButtons
          acceptedTerms={acceptedTerms}
          registrationPhone={{
            phone: phoneNumber,
            countryCode: phoneCountry.code,
            dialCode: phoneCountry.dial_code,
            phoneDigits: phoneCountry.phone_digits,
          }}
        />
      </div>

      <div className="space-y-2 text-center text-sm text-muted">
        <p>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
        <p>
          Want to sell?{" "}
          <Link
            href="/register?role=seller"
            className="font-semibold text-primary hover:underline"
          >
            Create a seller account
          </Link>
        </p>
      </div>
    </section>
  );
}
