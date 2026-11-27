import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomerRegistrationForm } from "@/components/auth/CustomerRegistrationForm";
import { SellerRegistrationForm } from "@/components/auth/SellerRegistrationForm";

export const metadata: Metadata = {
  title: "Create an Àyòkáh account",
  description:
    "Create an Àyòkáh account to shop or sell in our marketplace.",
  alternates: { canonical: "/register" },
  openGraph: {
    type: "website",
    url: "/register",
    title: "Create an Àyòkáh account",
    description: "Join Àyòkáh to shop or sell in our marketplace.",
  },
};

type SearchParams = {
  role?: string | string[];
};

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

async function RegisterContent({
  searchParams,
}: Readonly<{
  searchParams: Promise<SearchParams>;
}>) {
  const params = await searchParams;

  return firstValue(params.role) === "customer" ? (
    <CustomerRegistrationForm />
  ) : (
    <SellerRegistrationForm />
  );
}

export default function RegisterPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<SearchParams>;
}>) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading account…</p>}>
      <RegisterContent searchParams={searchParams} />
    </Suspense>
  );
}