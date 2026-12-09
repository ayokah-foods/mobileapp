import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cookie,
  Database,
  FileText,
  Globe,
  HelpCircle,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Àyòkáh Marketplace collects, uses, protects, and shares personal data across our web storefront and mobile app for customers, sellers, and delivery riders.",
  alternates: {
    canonical: "/privacy",
  },
};

const DATA_COLLECTED = [
  {
    title: "Account & Profile Information",
    badge: "Identity",
    description:
      "Details you provide when registering or updating your buyer, seller, or rider profile on Àyòkáh.",
    points: [
      "Name, email, password, phone/WhatsApp number, country, and identifiers from Google or LinkedIn sign-in where used.",
      "Seller storefront and pickup details. Nigerian sellers may provide an 11-digit BVN; sellers in other supported countries provide an identity type, number, and identity document.",
      "Business sellers provide a registered business name, registration number, and registration document. Seller payout account details are also collected where provided.",
    ],
    Icon: UserCheck,
    accentClass: "bg-primary/10 text-primary",
  },
  {
    title: "Orders, Delivery & Payment Context",
    badge: "Transactions",
    description:
      "Information needed to process orders, calculate shipping rates, convert currency, and fulfill deliveries.",
    points: [
      "Cart and wishlist contents, order and service-booking history, order contact details, delivery addresses, Google Maps place selections, and receipts.",
      "Stripe's Payment Element processes checkout payment details. Ayokah receives payment-intent identifiers, payment status, and transaction details; the app checkout does not send full card numbers or security codes to Ayokah's API.",
      "Seller payout records may include bank and account identifiers. Monnify is used for Nigerian BVN and payout-account matching where applicable.",
    ],
    Icon: Database,
    accentClass: "bg-secondary/10 text-secondary",
  },
  {
    title: "Device, Usage & Support Records",
    badge: "Security & Care",
    description:
      "Technical and support data collected to keep the platform fast, secure, and responsive across browsers and mobile WebViews.",
    points: [
      "IP address, device/browser and operating-system details, security logs, and app activity such as searches, cart, wishlist, and checkout events.",
      "With analytics consent, registration may send a FingerprintJS browser identifier, screen resolution, time zone, and language.",
      "With analytics consent, visitor analytics may record page paths and titles, the previous page, referring hostname, UTM source/medium/campaign, time zone, and time spent on a page.",
      "When push notifications are enabled, we register an FCM device token with the device platform/type and language so we can deliver notifications to the right device.",
    ],
    Icon: Lock,
    accentClass: "bg-tertiary/10 text-tertiary",
  },
  {
    title: "Messages & Submitted Content",
    badge: "Support & Content",
    description:
      "Information you choose to send to Àyòkáh through support, safety reports, listings, or conversations.",
    points: [
      "Contact requests may include your name, email, optional phone number, topic, subject, optional order reference, and message.",
      "Item reports may include the item or seller reference, product link, report reason, details, optional reporter email, and an optional evidence photo.",
      "Seller listings and chats may include text and files or media you upload, such as listing images and conversation attachments.",
    ],
    Icon: HelpCircle,
    accentClass: "bg-secondary/10 text-secondary",
  },
];

const HOW_WE_USE_DATA = [
  "Create and manage customer, seller, and rider accounts and keep authentication sessions secure.",
  "Process orders, coordinate merchant packing and rider/courier pickups, and display accurate local currency pricing.",
  "Facilitate payments, escrow protection, refunds, and merchant or rider settlements.",
  "Verify accounts, prevent fraud, enforce marketplace policies, and resolve item safety or damage reports.",
  "With analytics consent, understand visits and campaign performance and improve marketplace discovery and usability.",
  "Provide customer care via email, contact forms, and WhatsApp support, and send essential order or account updates.",
];

const WHEN_WE_SHARE = [
  {
    title: "Merchants, Riders & Courier Partners",
    detail:
      "We share necessary order, contact, and delivery address details with the relevant seller, rider, or shipping carrier so your items can be packed, picked up, and delivered.",
    Icon: Globe,
  },
  {
    title: "Payment, Verification & Cloud Infrastructure",
    detail:
      "Stripe processes checkout payments. Monnify is used for Nigerian BVN and payout-account matching where applicable. Hosting, database, email, and messaging providers process information needed to run Àyòkáh.",
    Icon: Lock,
  },
  {
    title: "Maps, Sign-in & Notifications",
    detail:
      "Google Maps processes place selections; Google or LinkedIn may process sign-in details; Firebase Cloud Messaging delivers opted-in push notifications. Google Analytics may be used when configured and consented to.",
    Icon: Lock,
  },
  {
    title: "Legal, Safety & Compliance Requirements",
    detail:
      "We may disclose information when required by applicable law, regulation, or court process, or to protect the rights, safety, and integrity of Àyòkáh and its users.",
    Icon: ShieldCheck,
  },
];

const YOUR_RIGHTS = [
  "Access or request a copy of personal information associated with your account.",
  "Update inaccurate profile, contact, or storefront information directly or through support.",
  "Request deletion of your account and associated data in the app or at our account-deletion page. Some transaction, tax, fraud-prevention, or statutory records may need to be retained.",
  "Manage cookies and browser/device storage preferences at any time via our Cookie Policy or device settings.",
];

export default function PrivacyPolicyPage() {
  return (
    <div className="w-full bg-background text-foreground">
      {/* ==================== HERO HEADER ==================== */}
      <section className="ayokah-about-hero relative overflow-hidden">
        <div className="ayokah-kente-strip" aria-hidden="true" />
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
            <Sparkles size={14} aria-hidden="true" />
            Data &amp; Privacy
          </span>

          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Privacy <span className="text-primary">Policy</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            How Àyòkáh Marketplace collects, uses, safeguards, and shares
            information when you browse, shop, sell, or deliver on our web
            storefront and mobile app.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/contact-us"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
            >
              <Mail size={18} aria-hidden="true" />
              <span>Privacy Inquiries</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link
              href="/cookies"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 text-sm font-semibold text-foreground hover:bg-surface touch-manipulation"
            >
              <Cookie size={18} className="text-primary" aria-hidden="true" />
              <span>Cookie Policy</span>
            </Link>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="privacy-controller-heading"
        className="mx-auto max-w-5xl px-4 pt-8 sm:px-6"
      >
        <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <h2
            id="privacy-controller-heading"
            className="font-heading text-lg font-bold text-foreground"
          >
            Who is responsible for your information?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Àyòkáh UK Ltd operates Àyòkáh Marketplace and is responsible for
            handling the personal information described in this policy.
          </p>
          <address className="mt-3 not-italic text-sm leading-relaxed text-foreground/90">
            Registered office: 77 The Lakes, Larkfield, Aylesford, ME20 6SJ,
            United Kingdom.
            <br />
            Company number: 15498496.
            <br />
            Privacy contact:{" "}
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

      {/* ==================== INFORMATION WE COLLECT ==================== */}
      <section
        aria-labelledby="privacy-collected-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Information We Collect
          </span>
          <h2
            id="privacy-collected-heading"
            className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            What data helps power Àyòkáh
          </h2>
          <p className="mt-2 text-sm text-muted">
            We collect only the details needed to run a trustworthy marketplace
            for customers, merchants, and delivery riders.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {DATA_COLLECTED.map(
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

      {/* ==================== HOW WE USE INFORMATION ==================== */}
      <section
        aria-labelledby="privacy-usage-heading"
        className="border-y border-border bg-surface py-10 sm:py-14"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="rounded-3xl border border-border bg-background p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <FileText size={21} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="privacy-usage-heading"
                  className="font-heading text-xl font-bold text-foreground sm:text-2xl"
                >
                  How we use your information
                </h2>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  Your details are used to deliver marketplace services, keep
                  transactions safe, and support you when needed.
                </p>

                <ul className="mt-4 space-y-2.5">
                  {HOW_WE_USE_DATA.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground/90 sm:text-sm"
                    >
                      <CheckCircle2
                        size={17}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-primary"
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

      {/* ==================== SHARING, RETENTION & RIGHTS ==================== */}
      <section
        aria-labelledby="privacy-sharing-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Sharing &amp; Protection
          </span>
          <h2
            id="privacy-sharing-heading"
            className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            When data is shared and how we protect it
          </h2>
          <p className="mt-2 text-sm text-muted">
            We do not sell your personal information to third-party data
            brokers.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
          {WHEN_WE_SHARE.map(({ title, detail, Icon }) => (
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

        {/* Retention & Your Rights */}
        <div className="mt-8 rounded-3xl border border-border bg-surface p-6 sm:p-8">
          <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">
            Data retention &amp; your privacy rights
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">
            Àyòkáh does not currently publish one fixed retention period for
            every data category. We retain personal information only for as long
            as needed to provide services, settle orders or disputes, and meet
            accounting, tax, or regulatory requirements, applying security
            safeguards appropriate to the sensitivity of the data.
          </p>

          <ul className="mt-4 space-y-2.5">
            {YOUR_RIGHTS.map((right) => (
              <li
                key={right}
                className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground/90 sm:text-sm"
              >
                <ShieldCheck
                  size={17}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <span>{right}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom CTA */}
        <div className="mt-8 overflow-hidden rounded-3xl border border-border bg-secondary text-secondary-foreground">
          <div className="ayokah-kente-strip" aria-hidden="true" />
          <div className="flex flex-col gap-5 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-heading text-xl font-extrabold sm:text-2xl">
                Have a privacy or account data request?
              </h2>
              <p className="mt-1.5 text-sm opacity-90">
                Contact our team directly or check our Cookie Policy and FAQs
                for more details.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
              <Link
                href="/delete-account"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-secondary-foreground/25 px-6 text-sm font-semibold text-secondary-foreground hover:bg-secondary-foreground/10 touch-manipulation"
              >
                <Trash2 size={16} aria-hidden="true" />
                <span>Request data deletion</span>
              </Link>
              <Link
                href="/contact-us"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
              >
                <span>Contact Support</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/faq"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-secondary-foreground/25 px-6 text-sm font-semibold text-secondary-foreground hover:bg-secondary-foreground/10 touch-manipulation"
              >
                <HelpCircle size={16} aria-hidden="true" />
                <span>Browse FAQs</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
