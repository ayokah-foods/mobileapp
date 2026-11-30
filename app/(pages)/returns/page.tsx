import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  HelpCircle,
  PackageArrowBendUpLeft,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Return & Refund Policy",
  description:
    "Eligibility windows, return steps, perishable and damaged item reporting, and refund timelines on Àyòkáh Marketplace.",
  alternates: {
    canonical: "/returns",
  },
};

const ELIGIBILITY_CARDS = [
  {
    title: "Non-Perishable Goods",
    window: "Within 7 Days",
    badge: "Eligible",
    description:
      "Dry pantry items, fashion, accessories, homeware, and general retail items may be eligible for return within 7 days of delivery.",
    points: [
      "Must be unused, unwashed, and in original sealed packaging with tags or labels intact.",
      "Include order reference details and clear photos if an item arrived incorrect or faulty.",
    ],
    Icon: PackageArrowBendUpLeft,
    accentClass: "bg-primary/10 text-primary",
  },
  {
    title: "Perishable & Damaged Items",
    window: "Within 24 Hours",
    badge: "Priority Review",
    description:
      "Fresh/frozen staples, groceries, or parcels that arrive damaged, spoiled, leaked, or missing items must be flagged promptly.",
    points: [
      "Report within 24 hours of delivery with clear photos of the item and packaging.",
      "Helps our Trust & Safety and support team arrange a prompt refund or replacement.",
    ],
    Icon: ShieldAlert,
    accentClass: "bg-tertiary/10 text-tertiary",
  },
  {
    title: "Non-Returnable Exceptions",
    window: "Case-by-Case",
    badge: "Policy",
    description:
      "Certain opened consumables, hygiene items, or completed services cannot be returned once opened or delivered unless faulty.",
    points: [
      "Opened food/groceries, personal care/hygiene items, or custom/perishable goods opened after delivery.",
      "Completed lifestyle services once rendered, subject to service quality review.",
    ],
    Icon: AlertTriangle,
    accentClass: "bg-secondary/10 text-secondary",
  },
];

const RETURN_STEPS = [
  {
    step: "1",
    title: "Flag the Issue & Gather Photos",
    detail:
      "Check your order details and take clear photos showing the item, packaging condition, or shipping label—especially for damaged, spoiled, or wrong items.",
  },
  {
    step: "2",
    title: "Submit a Report or Contact Support",
    detail:
      "Use our Report an Item page for damaged, unsafe, or misleading listings, or reach out via Contact Us / WhatsApp Care with your order reference.",
  },
  {
    step: "3",
    title: "Verification & Return Instructions",
    detail:
      "Our team reviews the request with the merchant or courier. Where a return is required, you will receive clear return/handoff instructions.",
  },
  {
    step: "4",
    title: "Refund Issued to Original Method",
    detail:
      "Once the return or claim is approved and verified, refunds are processed back to your original payment method—bank processing times may vary slightly.",
  },
];

export default function ReturnsPage() {
  return (
    <div className="w-full bg-background text-foreground">
      {/* ==================== HERO HEADER ==================== */}
      <section className="ayokah-about-hero relative overflow-hidden">
        <div className="ayokah-kente-strip" aria-hidden="true" />
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">


          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Return &amp; <span className="text-primary">Refund Policy</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Clear guidelines on return windows, damaged or perishable item
            reporting, and how refunds work when something isn&apos;t right
            with your order.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/report-item"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
            >
              <ShieldAlert size={18} aria-hidden="true" />
              <span>Report an Item</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link
              href="/contact-us"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 text-sm font-semibold text-foreground hover:bg-surface touch-manipulation"
            >
              <HelpCircle size={18} className="text-primary" aria-hidden="true" />
              <span>Contact Support</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== ELIGIBILITY & WINDOWS ==================== */}
      <section
        aria-labelledby="return-eligibility-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Eligibility &amp; Timeframes
          </span>
          <h2
            id="return-eligibility-heading"
            className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            Return windows by item type
          </h2>
          <p className="mt-2 text-sm text-muted">
            Because Àyòkáh covers groceries, perishables, fashion, and
            everyday goods, review timelines depend on item category and
            condition.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {ELIGIBILITY_CARDS.map(
            ({ title, window, badge, description, points, Icon, accentClass }) => (
              <article
                key={title}
                className="flex flex-col justify-between rounded-3xl border border-border bg-surface p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex size-11 items-center justify-center rounded-2xl ${accentClass}`}
                    >
                      <Icon size={21} aria-hidden="true" />
                    </span>
                    <span className="rounded-full border border-border bg-background px-3 py-1 text-xs font-bold text-foreground">
                      {badge}
                    </span>
                  </div>

                  <p className="mt-4 font-heading text-xl font-extrabold text-primary">
                    {window}
                  </p>
                  <h3 className="mt-1 font-heading text-lg font-bold text-foreground">
                    {title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">
                    {description}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-border/80 pt-4">
                    {points.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90"
                      >
                        <CheckCircle2
                          size={15}
                          aria-hidden="true"
                          className="mt-0.5 shrink-0 text-primary"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            )
          )}
        </div>
      </section>

      {/* ==================== HOW TO REQUEST A RETURN / REFUND ==================== */}
      <section
        aria-labelledby="return-process-heading"
        className="border-y border-border bg-surface py-10 sm:py-14"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Process
            </span>
            <h2
              id="return-process-heading"
              className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
            >
              How returns and refunds work
            </h2>
          </div>

          <ol className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {RETURN_STEPS.map(({ step, title, detail }) => (
              <li
                key={step}
                className="rounded-2xl border border-border bg-background p-5 sm:p-6"
              >
                <span className="inline-flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-extrabold text-primary">
                  {step}
                </span>
                <h3 className="mt-3 font-heading text-base font-bold text-foreground">
                  {title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                  {detail}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ==================== REFUND & ESCROW SUMMARY ==================== */}
      <section
        aria-labelledby="refund-details-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <CreditCard size={19} aria-hidden="true" />
            </span>
            <h2
              id="refund-details-heading"
              className="mt-3.5 font-heading text-base font-bold text-foreground"
            >
              Original Payment Method
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
              Approved refunds are returned to the card, wallet, or payment
              method used at checkout.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
              <Clock size={19} aria-hidden="true" />
            </span>
            <h2 className="mt-3.5 font-heading text-base font-bold text-foreground">
              Processing &amp; Bank Clearing
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
              Once approved, we initiate your refund promptly; card issuers and
              banks may take a few working days to post funds to your statement.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileCheck2 size={19} aria-hidden="true" />
            </span>
            <h2 className="mt-3.5 font-heading text-base font-bold text-foreground">
              Escrow &amp; Dispute Support
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
              Order funds are protected during fulfillment so our team can step
              in fairly if items arrive damaged, incomplete, or not as
              described.
            </p>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-8 overflow-hidden rounded-3xl border border-border bg-secondary text-secondary-foreground">
          <div className="ayokah-kente-strip" aria-hidden="true" />
          <div className="flex flex-col gap-5 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-heading text-xl font-extrabold sm:text-2xl">
                Need help with a recent order or return?
              </h2>
              <p className="mt-1.5 text-sm opacity-90">
                Submit a photo report for a damaged or problematic item, or
                message our support team directly.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
              <Link
                href="/report-item"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
              >
                <ShieldCheck size={16} aria-hidden="true" />
                <span>Report an Item</span>
              </Link>
              <Link
                href="/contact-us"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-secondary-foreground/25 px-6 text-sm font-semibold text-secondary-foreground hover:bg-secondary-foreground/10 touch-manipulation"
              >
                <span>Contact Support</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
