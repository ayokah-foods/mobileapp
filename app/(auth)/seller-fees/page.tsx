import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  CircleHelp,
  HandCoins,
  Repeat2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Seller fees",
  description:
    "Review Àyòkáh seller subscription, sales commission and payout fees before joining.",
  alternates: { canonical: "/seller-fees" },
  openGraph: {
    type: "website",
    url: "/seller-fees",
    title: "Seller fees on Àyòkáh",
    description:
      "A clear overview of seller subscription, sales commission and payout fees.",
  },
};

const feeItems = [
  {
    title: "Subscription fee",
    icon: Repeat2,
    value: "£0",
    summary: "There is no subscription charge to join Àyòkáh as a seller.",
    note: "Free to get started",
  },
  {
    title: "Sales commission",
    icon: BadgePercent,
    value: "5%",
    summary: "Applies to sales of products and services.",
    note: "Electronics: 7%",
  },
  {
    title: "Payout transaction fee",
    icon: HandCoins,
    value: "5%",
    summary: "Applies only when a withdrawal is greater than £500.",
    note: "No fee on withdrawals of £500 or less",
  },
];

export default function SellerFeesPage() {
  return (
    <div className="space-y-8">
      <header>
        <Link
          href="/become-a-seller"
          className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to selling on Àyòkáh
        </Link>
        <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
          <CircleHelp size={14} aria-hidden="true" />
          Seller fees
        </p>
        <h1 className="mt-4 font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
          Clear fees, before you get started.
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Here is an overview of the fees for selling on Àyòkáh, including
          subscription, sales commission and payouts.
        </p>
      </header>

      <section aria-labelledby="seller-fees-heading">
        <h2
          id="seller-fees-heading"
          className="font-heading text-xl font-bold text-foreground"
        >
          Fees at a glance
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {feeItems.map(({ title, icon: Icon, value, summary, note }) => (
            <article
              key={title}
              className="flex flex-col rounded-2xl border border-border bg-surface p-5"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon size={21} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-muted">{title}</h3>
              <p className="mt-1 font-heading text-3xl font-bold text-foreground">
                {value}
              </p>
              <p className="mt-3 flex-1 text-sm leading-6 text-muted">
                {summary}
              </p>
              <p className="mt-4 rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground">
                {note}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-background p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-foreground">
          What to know
        </h2>
        <ul className="mt-3 space-y-3 text-sm leading-6 text-muted">
          <li>
            Product and service sales have a 5% commission, with electronics at
            7%.
          </li>
          <li>
            The 5% payout transaction fee applies only to withdrawals above
            £500.
          </li>
          <li>There is no subscription fee to open a seller account.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:flex sm:items-center sm:justify-between sm:gap-5 sm:p-6">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Ready to start selling?
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Create your seller account and bring your products or services to
            Àyòkáh.
          </p>
        </div>
        <Link
          href="/register?role=seller"
          className="mt-4 inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:mt-0"
        >
          Register to sell
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
