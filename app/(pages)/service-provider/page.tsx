import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bike,
  CalendarCheck2,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  HelpCircle,
  KeyRound,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wrench,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Become a Service Provider on Àyòkáh",
  description:
    "Offer home cleaning, laundry, private chef, or event services on Àyòkáh. Customers book a date and pay upfront, and payout releases when they share their confirmation code.",
  alternates: {
    canonical: "/service-provider",
  },
};

const BOOKING_PAYOUT_STEPS = [
  {
    step: "Step 01",
    title: "Publish Your Service & Availability",
    summary:
      "List your service package, pricing, service area, and open dates so customers can book slots that fit your schedule.",
    bullets: [
      "Ideal for home cleaning, laundry, private chef, event support, and skilled home services.",
      "Set clear scope, duration, and open dates so expectations are aligned upfront.",
    ],
    Icon: CalendarCheck2,
    accentClass: "bg-primary/10 text-primary",
  },
  {
    step: "Step 02",
    title: "Customer Books a Date & Pays Upfront",
    summary:
      "When a customer reserves your date, they complete payment at booking—confirming serious demand before you travel or prepare.",
    bullets: [
      "Locks in your scheduled date and time slot with verified payment.",
      "Funds are held safely in escrow while the service is scheduled and in progress.",
    ],
    Icon: CreditCard,
    accentClass: "bg-secondary/10 text-secondary",
  },
  {
    step: "Step 03",
    title: "Deliver the Service on the Scheduled Date",
    summary:
      "Arrive on time, complete the booked service to Àyòkáh quality standards, and walk the customer through the finished work.",
    bullets: [
      "Clear communication before arrival helps keep appointments smooth and on schedule.",
      "Keep service quality high to earn repeat bookings and strong ratings.",
    ],
    Icon: Wrench,
    accentClass: "bg-tertiary/10 text-tertiary",
  },
  {
    step: "Step 04",
    title: "Collect Confirmation Code & Receive Payout",
    summary:
      "Once the customer is satisfied with the completed job, they share their unique confirmation code with you—triggering your payment release.",
    bullets: [
      "Verifies real completion and protects both the customer and service provider.",
      "Only share or mark complete once the booked work has been delivered as agreed.",
    ],
    Icon: KeyRound,
    accentClass: "bg-primary/10 text-primary",
  },
];

const PROVIDER_SERVICES = [
  "Home & Deep Cleaning",
  "Laundry & Garment Care",
  "Private Chef & Meal Prep",
  "Event Support & Hosting",
  "Home & Lifestyle Assistance",
];

const PROVIDER_BENEFITS = [
  {
    title: "Guaranteed Booking Commitment",
    description:
      "Customers pay when booking their date, reducing no-shows and wasted prep time.",
    Icon: ClipboardCheck,
  },
  {
    title: "Code-Verified Payment Release",
    description:
      "Payout is released once the customer gives you their confirmation code upon job completion.",
    Icon: KeyRound,
  },
  {
    title: "Verified Marketplace Trust",
    description:
      "Built-in booking records, clear terms, and support help you grow repeat local clients.",
    Icon: ShieldCheck,
  },
];

export default function ServiceProviderPage() {
  return (
    <div className="w-full bg-background text-foreground">
      {/* ==================== HERO HEADER ==================== */}
      <section className="ayokah-about-hero relative overflow-hidden">
        <div className="ayokah-kente-strip" aria-hidden="true" />
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          

          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Offer Services &amp; Get Paid on{" "}
            <span className="text-primary">Confirmation</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Join Àyòkáh as a service provider. Customers pick a date and pay
            upfront when booking—and your payout is released as soon as the
            customer gives you their confirmation code after the service is
            completed.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {PROVIDER_SERVICES.map((service) => (
              <span
                key={service}
                className="rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-foreground"
              >
                {service}
              </span>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/contact"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
            >
              <UserCheck size={18} aria-hidden="true" />
              <span>Apply as Service Provider</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link
              href="/faq"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 text-sm font-semibold text-foreground hover:bg-surface touch-manipulation"
            >
              <HelpCircle size={18} className="text-primary" aria-hidden="true" />
              <span>Service FAQs</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== HOW BOOKING & CODE PAYOUT WORKS ==================== */}
      <section
        aria-labelledby="provider-flow-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Booking &amp; Payout Flow
          </span>
          <h2
            id="provider-flow-heading"
            className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            How booking, payment &amp; confirmation codes work
          </h2>
          <p className="mt-2 text-sm text-muted">
            Every booking follows a clear four-step flow so customers get
            reliable service and providers get paid cleanly upon completion.
          </p>
        </div>

        <ol className="mt-8 space-y-4">
          {BOOKING_PAYOUT_STEPS.map(
            ({ step, title, summary, bullets, Icon, accentClass }) => (
              <li
                key={step}
                className="rounded-3xl border border-border bg-surface p-5 sm:p-7"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div
                    className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${accentClass}`}
                  >
                    <Icon size={22} aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                        {step}
                      </span>
                      <h3 className="font-heading text-lg font-bold text-foreground sm:text-xl">
                        {title}
                      </h3>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {summary}
                    </p>

                    <ul className="mt-3.5 space-y-2 border-t border-border/80 pt-3.5">
                      {bullets.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90 sm:text-sm"
                        >
                          <CheckCircle2
                            size={16}
                            aria-hidden="true"
                            className="mt-0.5 shrink-0 text-primary"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            )
          )}
        </ol>
      </section>

      {/* ==================== KEY BENEFITS ==================== */}
      <section
        aria-labelledby="provider-benefits-heading"
        className="border-y border-border bg-surface py-10 sm:py-14"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {PROVIDER_BENEFITS.map(({ title, description, Icon }) => (
              <div
                key={title}
                className="rounded-2xl border border-border bg-background p-5"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon size={19} aria-hidden="true" />
                </span>
                <h2
                  id={
                    title === PROVIDER_BENEFITS[0].title
                      ? "provider-benefits-heading"
                      : undefined
                  }
                  className="mt-3.5 font-heading text-base font-bold text-foreground"
                >
                  {title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== RIDER SERVICE CALLOUT & CTA ==================== */}
      <section
        aria-label="Rider service and provider onboarding"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        {/* Upcoming Rider Service Notice */}
        <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-secondary/10 text-secondary">
                <Bike size={22} aria-hidden="true" />
              </span>
              <div>
                <span className="inline-block rounded-full bg-secondary/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-secondary">
                  Upcoming Service
                </span>
                <h2 className="mt-1.5 font-heading text-lg font-bold text-foreground sm:text-xl">
                  Want to become a delivery rider instead?
                </h2>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted sm:text-sm">
                  Rider dispatch is a separate upcoming service on Àyòkáh.
                  Register your interest through contact support so you&apos;re
                  first in line when rider onboarding opens.
                </p>
              </div>
            </div>

            <Link
              href="/contact-us"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-xs font-semibold text-foreground hover:bg-surface sm:text-sm touch-manipulation"
            >
              <span>Express Rider Interest</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-8 overflow-hidden rounded-3xl border border-border bg-secondary text-secondary-foreground">
          <div className="ayokah-kente-strip" aria-hidden="true" />
          <div className="flex flex-col gap-5 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-heading text-xl font-extrabold sm:text-2xl">
                Ready to start taking booked service appointments?
              </h2>
              <p className="mt-1.5 text-sm opacity-90">
                Get onboarded as a service provider on Àyòkáh and receive
                payouts backed by customer confirmation codes.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
              <Link
                href="/contact-us"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
              >
                <span>Get Started</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/terms"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-secondary-foreground/25 px-6 text-sm font-semibold text-secondary-foreground hover:bg-secondary-foreground/10 touch-manipulation"
              >
                <span>Platform Terms</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
