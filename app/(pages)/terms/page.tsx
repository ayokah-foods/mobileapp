import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  HelpCircle,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Store,
  Truck,
  UserCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms governing accounts, orders, payments, merchant storefronts, delivery riders, prohibited items, and liability on Àyòkáh Marketplace.",
  alternates: {
    canonical: "/terms",
  },
};

const CORE_RULES = [
  {
    title: "Accounts & Accurate Details",
    badge: "Eligibility",
    description:
      "You must provide accurate, up-to-date information when creating or using an account on Àyòkáh and keep your login credentials secure.",
    points: [
      "You are responsible for activity carried out under your account and for notifying us promptly of unauthorized access.",
      "Merchants and riders must complete required verification and keep business, contact, and pickup/delivery details accurate.",
    ],
    Icon: UserCheck,
    accentClass: "bg-primary/10 text-primary",
  },
  {
    title: "Listings, Orders & Pricing",
    badge: "Marketplace",
    description:
      "Merchants are responsible for listing accurate product details, weights, stock availability, and pricing; order acceptance depends on stock and verification.",
    points: [
      "Prices may display in your local currency and reflect applicable shipping rates before checkout completion.",
      "We reserve the right to cancel, limit, or refund orders where pricing/stock errors, suspected fraud, or policy issues arise.",
    ],
    Icon: Store,
    accentClass: "bg-secondary/10 text-secondary",
  },
  {
    title: "Payments, Escrow & Settlement",
    badge: "Transactions",
    description:
      "Payments processed through supported gateways are subject to authorization, fraud checks, escrow rules, and applicable platform fees or taxes.",
    points: [
      "Buyer payments are handled through approved checkout methods; merchant payouts follow verification and settlement rules.",
      "Returns, damaged/perishable claims, and refunds are governed by our Return & Refund Policy.",
    ],
    Icon: CreditCard,
    accentClass: "bg-tertiary/10 text-tertiary",
  },
];

const CONDUCT_AND_PROHIBITED = [
  "Do not list, sell, or request counterfeit goods, expired or unsafe consumables, unlabeled restricted substances, or items prohibited by law or customs.",
  "Do not use the platform or messaging channels for fraud, off-platform payment diversion, harassment, misleading claims, or intellectual property infringement.",
  "Do not scrape, disrupt, reverse-engineer, or interfere with Àyòkáh's web storefront, mobile app, APIs, or security controls.",
  "Sellers and riders must pack, handle, and deliver items safely and in line with dispatch schedules and marketplace standards.",
];

const LIABILITY_TERMS = [
  {
    title: "Platform Role & Availability",
    detail:
      "Àyòkáh provides marketplace and service discovery infrastructure and may update, pause, or modify features, schedules, or availability without prior notice where reasonably necessary.",
    Icon: Truck,
  },
  {
    title: "Limitation of Liability",
    detail:
      "To the fullest extent permitted by applicable law, Àyòkáh is not liable for indirect, incidental, or consequential losses, delays outside our reasonable control, or third-party service interruptions.",
    Icon: Scale,
  },
  {
    title: "Changes to these Terms",
    detail:
      "We may revise these Terms & Conditions from time to time as the platform evolves; continuing to use Àyòkáh after updated terms are posted constitutes acceptance of the revised terms.",
    Icon: FileCheck2,
  },
];

export default function TermsConditionPage() {
  return (
    <div className="w-full bg-background text-foreground">
      {/* ==================== HERO HEADER ==================== */}
      <section className="ayokah-about-hero relative overflow-hidden">
        <div className="ayokah-kente-strip" aria-hidden="true" />
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">

          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Terms &amp; <span className="text-primary">Conditions</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            The rules and responsibilities that apply when you browse, shop,
            sell, or deliver on Àyòkáh Marketplace across our website and
            mobile app.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/privacy"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
            >
              <ShieldCheck size={18} aria-hidden="true" />
              <span>Privacy Policy</span>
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

      <section
        aria-labelledby="terms-operator-heading"
        className="mx-auto max-w-5xl px-4 pt-8 sm:px-6"
      >
        <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <h2
            id="terms-operator-heading"
            className="font-heading text-lg font-bold text-foreground"
          >
            Marketplace operator
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            These Terms are between you and Àyòkáh UK Ltd, the operator of
            Àyòkáh Marketplace.
          </p>
          <address className="mt-3 not-italic text-sm leading-relaxed text-foreground/90">
            Registered office: 77 The Lakes, Larkfield, Aylesford, ME20 6SJ,
            United Kingdom.
            <br />
            Company number: 15498496.
            <br />
            Contact:{" "}
            <a
              href="mailto:support@ayokah.co.uk"
              className="font-semibold text-primary underline"
            >
              support@ayokah.co.uk
            </a>
          </address>
          <p className="mt-3 text-xs text-muted">
            Effective date:{" "}
            <time dateTime="2026-12-09">9 December 2026</time>
          </p>
        </div>
      </section>

      {/* ==================== ACCEPTANCE & CORE TERMS ==================== */}
      <section
        aria-labelledby="terms-core-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Agreement
          </span>
          <h2
            id="terms-core-heading"
            className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            Using Àyòkáh Marketplace
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            By accessing or using Àyòkáh Marketplace—whether as a buyer,
            seller, delivery rider, or visitor—you agree to comply with these
            Terms &amp; Conditions along with our Privacy Policy, Cookie Policy,
            Shipping Policy, and Return &amp; Refund Policy. If you do not
            agree with these terms, please do not use the platform.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {CORE_RULES.map(
            ({ title, badge, description, points, Icon, accentClass }) => (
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

                  <h3 className="mt-4 font-heading text-lg font-bold text-foreground">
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

      {/* ==================== ACCEPTABLE USE & PROHIBITED ITEMS ==================== */}
      <section
        aria-labelledby="terms-conduct-heading"
        className="border-y border-border bg-surface py-10 sm:py-14"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="rounded-3xl border border-border bg-background p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-tertiary/10 text-tertiary">
                <AlertTriangle size={21} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="terms-conduct-heading"
                  className="font-heading text-xl font-bold text-foreground sm:text-2xl"
                >
                  Acceptable use &amp; prohibited conduct
                </h2>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  To keep Àyòkáh safe and trusted for every household, merchant,
                  and rider, all users must follow these standards:
                </p>

                <ul className="mt-4 space-y-2.5">
                  {CONDUCT_AND_PROHIBITED.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground/90 sm:text-sm"
                    >
                      <ShieldAlert
                        size={17}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-tertiary"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== LIABILITY & POLICY UPDATES ==================== */}
      <section
        aria-labelledby="terms-liability-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Risk &amp; Governance
          </span>
          <h2
            id="terms-liability-heading"
            className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            Platform availability, liability &amp; updates
          </h2>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
          {LIABILITY_TERMS.map(({ title, detail, Icon }) => (
            <div
              key={title}
              className="rounded-2xl border border-border bg-surface p-5"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon size={19} aria-hidden="true" />
              </span>
              <h3 className="mt-3.5 font-heading text-base font-bold text-foreground">
                {title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                {detail}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-8 overflow-hidden rounded-3xl border border-border bg-secondary text-secondary-foreground">
          <div className="ayokah-kente-strip" aria-hidden="true" />
          <div className="flex flex-col gap-5 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-heading text-xl font-extrabold sm:text-2xl">
                Questions about these terms or a listing issue?
              </h2>
              <p className="mt-1.5 text-sm opacity-90">
                Contact our support team or report a listing that appears to
                violate our marketplace standards.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
              <Link
                href="/report-item"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
              >
                <span>Report an Item</span>
                <ArrowRight size={16} aria-hidden="true" />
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
