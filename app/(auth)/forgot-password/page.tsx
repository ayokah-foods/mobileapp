import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};

async function ForgotPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  const params = await searchParams;
  const email = Array.isArray(params.email) ? params.email[0] : params.email;
  return <ForgotPasswordForm initialEmail={email ?? ""} />;
}

export default function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted">Loading password reset…</p>}
    >
      <ForgotPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}