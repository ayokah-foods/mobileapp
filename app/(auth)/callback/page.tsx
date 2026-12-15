import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sign-in callback",
  robots: { index: false, follow: false },
};

export default function CallbackPage() {
  return (
    <section className="mx-auto max-w-lg space-y-5 rounded-3xl border border-border bg-surface p-6 text-center sm:p-8">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Sign-in link unavailable
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          This link is incomplete or expired. Start sign-in again to get a new
          link.
        </p>
      </div>
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Go to sign in
      </Link>
    </section>
  );
}
