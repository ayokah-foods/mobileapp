import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Box,
  CheckCircle2,
  Clock,
  Globe,
  HelpCircle,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Snowflake,
  Store,
  Truck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Shipping & Delivery Policy",
  description:
    "Delivery timelines, dispatch cutoffs, flat-rate UK product shipping, local rider zones, domestic courier shipping, and international diaspora delivery rules on Àyòkáh Marketplace.",
  alternates: {
    canonical: "/shipping",
  },
};

const SHIPPING_TIERS = [
  {
    title: "Local Same-City Rider Delivery",
    timeline: "24 – 48 Hours",
    badge: "Fastest",
    description:
      "Direct rider pickup from verified local merchants to your doorstep across active Àyòkáh delivery zones.",
    points: [
      "Ideal for fresh produce, frozen staples, pantry groceries, and daily essentials.",
      "Live status updates from merchant packing through rider pickup to drop-off.",
    ],
    Icon: Truck,
    accentClass: "bg-primary/10 text-primary",
  },
  {
    title: "Nationwide Domestic Courier",
    timeline: "1 – 3 Working Days",
    badge: "Tracked",
    description:
      "Reliable tracked parcel delivery across the UK through vetted courier partners. Standard UK product shipping is £4 per shipment.",
    points: [
      "The flat £4 UK product shipping rate applies per shipment.",
      "Full tracking reference provided as soon as the merchant hands over your parcel.",
    ],
    Icon: PackageCheck,
    accentClass: "bg-secondary/10 text-secondary",
  },
  {
    title: "International Diaspora Shipping",
    timeline: "3 – 7 Working Days",
    badge: "Worldwide",
    description:
      "Cross-border air courier delivery connecting authentic African merchants with diaspora households.",
    points: [
      "Timelines depend on destination country and local customs clearance procedures.",
      "Import duties or local customs taxes (where applicable) are determined by the destination authority.",
    ],
    Icon: Globe,
    accentClass: "bg-tertiary/10 text-tertiary",
  },
];

const DISPATCH_RULES = [
  {
    title: "Monday – Friday Standard Dispatch",
    detail:
      "Orders placed during working hours are confirmed by the merchant and scheduled for the next available courier or rider pickup slot.",
    Icon: Clock,
  },
  {
    title: "Friday 6:00 PM Weekend Cutoff",
    detail:
      "Orders submitted before 6:00 PM on Friday qualify for Saturday delivery where available. Orders placed after 6:00 PM on Friday or over the weekend are queued for Monday pickup.",
    Icon: AlertCircle,
  },
  {
    title: "Multi-Seller Orders & Split Parcels",
    detail:
      "When you check out with items from multiple stores, each merchant packs and dispatches their own items—so parcels may arrive separately with individual tracking updates.",
    Icon: Store,
  },
  {
    title: "Fresh, Frozen & Fragile Packaging",
    detail:
      "Sellers are required to seal liquids, spices, and perishables in leak-proof, insulated packaging suitable for transit.",
    Icon: Snowflake,
  },
];

const DELIVERY_CHECKLIST = [
  "Confirm your address using a Google Maps suggestion at checkout so riders and couriers get accurate pin coordinates.",
  "Provide an active mobile or WhatsApp number for doorstep arrival calls or delivery verification codes.",
  "Inspect perishable or fragile parcels upon arrival and report any damage or missing items with photos within 24 hours.",
];

export default function ShippingPage() {
  return (
    <div className="w-full bg-background text-foreground">
      {/* ==================== HERO HEADER ==================== */}
      <section className="ayokah-about-hero relative overflow-hidden">
        <div className="ayokah-kente-strip" aria-hidden="true" />
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">


          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Shipping &amp; <span className="text-primary">Delivery</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Transparent delivery windows, flat-rate UK product shipping, and
            reliable rider and courier networks—from local neighborhood stores to
            nationwide and diaspora doorsteps.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/how-to-order"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
            >
              <Box size={18} aria-hidden="true" />
              <span>How to Order</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link
              href="/faq"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 text-sm font-semibold text-foreground hover:bg-surface touch-manipulation"
            >
              <HelpCircle size={18} className="text-primary" aria-hidden="true" />
              <span>Delivery FAQs</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== DELIVERY OPTIONS & TIMELINES ==================== */}
      <section
        aria-labelledby="shipping-tiers-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Delivery Options
          </span>
          <h2
            id="shipping-tiers-heading"
            className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            Estimated delivery timelines
          </h2>
          <p className="mt-2 text-sm text-muted">
            Standard product shipping within the UK is £4 per shipment.
            International delivery options and costs are shown at checkout
            based on your confirmed address and parcel details.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {SHIPPING_TIERS.map(
            ({
              title,
              timeline,
              badge,
              description,
              points,
              Icon,
              accentClass,
            }) => (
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
                    {timeline}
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

      {/* ==================== DISPATCH CUTOFFS & HANDLING ==================== */}
      <section
        aria-labelledby="dispatch-rules-heading"
        className="border-y border-border bg-surface py-10 sm:py-14"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Dispatch Schedule
            </span>
            <h2
              id="dispatch-rules-heading"
              className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
            >
              Cutoff times, multi-vendor orders &amp; packaging
            </h2>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {DISPATCH_RULES.map(({ title, detail, Icon }) => (
              <div
                key={title}
                className="rounded-2xl border border-border bg-background p-5 sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <h3 className="font-heading text-base font-bold text-foreground">
                    {title}
                  </h3>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-muted sm:text-sm">
                  {detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== SMOOTH DELIVERY CHECKLIST ==================== */}
      <section
        aria-labelledby="delivery-checklist-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
          <div className="flex items-start gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <MapPin size={21} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2
                id="delivery-checklist-heading"
                className="font-heading text-xl font-bold text-foreground sm:text-2xl"
              >
                Tips for a smooth delivery
              </h2>
              <p className="mt-1 text-xs text-muted sm:text-sm">
                A few quick checks at checkout help prevent missed drop-offs or
                routing delays.
              </p>

              <ul className="mt-4 space-y-2.5">
                {DELIVERY_CHECKLIST.map((tip) => (
                  <li
                    key={tip}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground/90 sm:text-sm"
                  >
                    <ShieldCheck
                      size={17}
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-primary"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Support Banner */}
        <div className="mt-8 overflow-hidden rounded-3xl border border-border bg-secondary text-secondary-foreground">
          <div className="ayokah-kente-strip" aria-hidden="true" />
          <div className="flex flex-col gap-5 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-heading text-xl font-extrabold sm:text-2xl">
                Questions about a shipment or custom delivery zone?
              </h2>
              <p className="mt-1.5 text-sm opacity-90">
                Reach out to our dispatch and customer care team with your
                order reference or postcode.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
              <Link
                href="/contact-us"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
              >
                <span>Contact Support</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/report-item"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-secondary-foreground/25 px-6 text-sm font-semibold text-secondary-foreground hover:bg-secondary-foreground/10 touch-manipulation"
              >
                <span>Report Damaged Item</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
