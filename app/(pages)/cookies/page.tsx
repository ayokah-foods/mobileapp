import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cookie,
  HelpCircle,
  Lock,
  Settings2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "How Àyòkáh Marketplace uses cookies, local storage, and analytics to keep your shopping session, cart, currency, and mobile experience running smoothly.",
  alternates: {
    canonical: "/cookies",
  },
};

const COOKIE_CATEGORIES = [
  {
    title: "Strictly Necessary & Session Storage",
    badge: "Always Active",
    description:
      "Essential for core marketplace and mobile WebView functionality—keeping you signed in, preserving your shopping cart, remembering your selected currency or region, and protecting form security.",
    examples: [
      "Authentication tokens, session state, and checkout cart persistence.",
      "Location-aware currency display and security/CSRF safeguards.",
      "Cannot be switched off without breaking basic shopping or seller tools.",
    ],
    Icon: Lock,
    accentClass: "bg-primary/10 text-primary",
  },
  {
    title: "Preferences & Functional Storage",
    badge: "Personalization",
    description:
      "Remembers your interface and browsing preferences so you don't have to reconfigure them on every visit or app launch.",
    examples: [
      "Preferred language, theme/display choices, and recent search or filter context.",
      "Remembering your previously confirmed delivery location or support entry point.",
    ],
    Icon: Settings2,
    accentClass: "bg-secondary/10 text-secondary",
  },
  {
    title: "Analytics & Performance Measurement",
    badge: "Insights",
    description:
      "Helps us understand how shoppers, sellers, and riders navigate Àyòkáh across mobile and desktop screens so we can improve load speed, search relevance, and reliability.",
    examples: [
      "Aggregated page views, navigation flows, and feature usage metrics.",
      "Identifying slow screens or errors on mobile connections before they impact more users.",
    ],
    Icon: BarChart3,
    accentClass: "bg-tertiary/10 text-tertiary",
  },
];

const CONTROL_STEPS = [
  "Use your cookie banner or preference controls where available to manage non-essential preferences.",
  "Adjust browser or device settings (Safari, Chrome, Android WebView, or iOS settings) to block or clear cookies and site storage at any time.",
  "Keep in mind that clearing or blocking essential storage may sign you out, empty unsaved cart items, or reset currency and region defaults.",
];

export default function CookiesPage() {
  return (
    <div className="w-full bg-background text-foreground">
      {/* ==================== HERO HEADER ==================== */}
      <section className="ayokah-about-hero relative overflow-hidden">
        <div className="ayokah-kente-strip" aria-hidden="true" />
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
            <Sparkles size={14} aria-hidden="true" />
            Privacy &amp; Storage
          </span>

          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Cookie <span className="text-primary">Policy</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            How Àyòkáh Marketplace uses cookies and similar browser or mobile
            app storage technologies to power a fast, reliable shopping and
            selling experience.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/contact-us"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
            >
              <Cookie size={18} aria-hidden="true" />
              <span>Contact Privacy Team</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link
              href="/faq"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 text-sm font-semibold text-foreground hover:bg-surface touch-manipulation"
            >
              <HelpCircle size={18} className="text-primary" aria-hidden="true" />
              <span>Read FAQs</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== WHAT COOKIES DO ==================== */}
      <section
        aria-labelledby="cookies-overview-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Overview
          </span>
          <h2
            id="cookies-overview-heading"
            className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            Why we use cookies and local storage
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            Cookies are small text files placed on your device when you visit a
            website, alongside similar technologies such as browser{" "}
            <code className="rounded bg-background px-1.5 py-0.5 text-xs font-semibold text-foreground border border-border">
              localStorage
            </code>{" "}
            and mobile WebView storage used inside the Àyòkáh app. They help the
            platform remember your cart, keep sessions secure, show accurate
            currency pricing, and improve performance across devices.
          </p>
        </div>

        {/* ==================== CATEGORIES ==================== */}
        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {COOKIE_CATEGORIES.map(
            ({ title, badge, description, examples, Icon, accentClass }) => (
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
                    {examples.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90"
                      >
                        <CheckCircle2
                          size={15}
                          aria-hidden="true"
                          className="mt-0.5 shrink-0 text-primary"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            )
          )}
        </div>
      </section>

      {/* ==================== MANAGING YOUR CHOICES ==================== */}
      <section
        aria-labelledby="cookie-controls-heading"
        className="border-y border-border bg-surface py-10 sm:py-14"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="rounded-3xl border border-border bg-background p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <ShieldCheck size={21} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="cookie-controls-heading"
                  className="font-heading text-xl font-bold text-foreground sm:text-2xl"
                >
                  How to manage or clear cookies
                </h2>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  You stay in control of how cookies and site data are stored on
                  your browser or mobile device.
                </p>

                <ul className="mt-4 space-y-2.5">
                  {CONTROL_STEPS.map((step) => (
                    <li
                      key={step}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground/90 sm:text-sm"
                    >
                      <CheckCircle2
                        size={17}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-primary"
                      />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== BOTTOM CTA ==================== */}
      <section
        aria-label="Related policies and support"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="overflow-hidden rounded-3xl border border-border bg-secondary text-secondary-foreground">
          <div className="ayokah-kente-strip" aria-hidden="true" />
          <div className="flex flex-col gap-5 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-heading text-xl font-extrabold sm:text-2xl">
                Questions about privacy or data on Àyòkáh?
              </h2>
              <p className="mt-1.5 text-sm opacity-90">
                Reach out to our support team or review our return and refund
                terms for orders.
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
                href="/returns"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-secondary-foreground/25 px-6 text-sm font-semibold text-secondary-foreground hover:bg-secondary-foreground/10 touch-manipulation"
              >
                <span>Return &amp; Refund Policy</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
