import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmOtpForm } from "@/components/auth/ConfirmOtpForm";

export const metadata: Metadata = {
  title: "Confirm your email",
  robots: { index: false, follow: false },
};

type SearchParams = {
  email?: string | string[];
  purpose?: string | string[];
  country_code?: string | string[];
};

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

async function ConfirmOtpContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  return (
    <ConfirmOtpForm
      email={firstValue(params.email)}
      purpose={firstValue(params.purpose)}
      countryCode={firstValue(params.country_code)}
    />
  );
}

export default function ConfirmOtpPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted">Loading confirmation…</p>}
    >
      <ConfirmOtpContent searchParams={searchParams} />
    </Suspense>
  );
}