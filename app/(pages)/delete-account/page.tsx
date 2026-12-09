import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Request Account Deletion",
  description:
    "Request deletion of your Àyòkáh account and associated personal data.",
  alternates: {
    canonical: "/delete-account",
  },
};

const deletionEmail =
  "mailto:support@ayokah.co.uk?subject=Account%20and%20data%20deletion%20request&body=Please%20delete%20my%20Ayokah%20account%20and%20associated%20personal%20data.%0A%0AAccount%20email%3A%0AAccount%20type%20(customer%20or%20seller)%3A";

export default function DeleteAccountPage() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
          <ShieldCheck size={14} aria-hidden="true" />
          Privacy request
        </span>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
          Request account deletion
        </h1>
        <p className="text-sm leading-6 text-muted sm:text-base">
          You can request deletion of your Àyòkáh account and associated
          personal data without using the mobile app.
        </p>
      </header>

      <section className="space-y-4 rounded-3xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="font-heading text-xl font-bold text-foreground">
          How to submit a request
        </h2>
        <ol className="list-inside list-decimal space-y-2 text-sm leading-6 text-foreground/90">
          <li>Email us from the address associated with your Àyòkáh account.</li>
          <li>Include your account type: customer or seller.</li>
          <li>
            Do not include your password, payment-card details, or identity
            documents in the email.
          </li>
        </ol>
        <a
          href={deletionEmail}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <Mail size={18} aria-hidden="true" />
          Email a deletion request
          <ArrowRight size={16} aria-hidden="true" />
        </a>
        <p className="text-sm leading-6 text-muted">
          We will verify that you control the account before acting on the
          request. Open orders, payouts, disputes, and records required for
          legal, tax, accounting, or fraud-prevention purposes may need to be
          resolved or retained.
        </p>
      </section>

      <section className="rounded-3xl border border-border bg-background p-6 sm:p-8">
        <h2 className="font-heading text-xl font-bold text-foreground">
          Delete a customer account in the app
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          If you can sign in as a customer, open Account Profile and use
          “Delete my account” to verify by email and submit a deletion request.
          You may need to resolve open orders or returns first. Seller account
          requests are reviewed by support because seller verification,
          payouts, and open orders may require additional handling.
        </p>
      </section>

      <p className="text-sm text-muted">
        Read our{" "}
        <Link href="/privacy" className="font-semibold text-primary underline">
          Privacy Policy
        </Link>{" "}
        or{" "}
        <Link
          href="/contact-us"
          className="font-semibold text-primary underline"
        >
          contact support
        </Link>{" "}
        with questions.
      </p>
    </main>
  );
}
