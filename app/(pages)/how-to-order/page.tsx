import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  HelpCircle,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "How to Order on Àyòkáh",
  description:
    "Step-by-step guide to browsing authentic African groceries, fashion, and lifestyle services, checking out securely, and tracking your Àyòkáh delivery.",
  alternates: {
    canonical: "/how-to-order",
  },
};

interface OrderStep {
  step: string;
  title: string;
  summary: string;
  tips: string[];
  Icon: React.ComponentType<{ size?: number; className?: string }>;
  accentClass: string;
}

const ORDER_STEPS: OrderStep[] = [
  {
    step: "Step 01",
    title: "Browse Products or Services",
    summary:
      "Search by item name, explore horizontal categories (Rice & Grains, Spices, Fresh & Frozen, Fashion, Beauty), or visit verified seller storefronts.",
    tips: [
      "Check net weights (g, kg, ml, litres), storage notes, and seller ratings on each product page.",
      "Shop across multiple verified stores in one session—every seller packs their items fresh.",
    ],
    Icon: Search,
    accentClass: "bg-primary/10 text-primary",
  },
  {
    step: "Step 02",
    title: "Add to Cart & Review Quantities",
    summary:
      "Tap Add to Cart on your chosen items, adjust pack sizes or quantities, and review your basket anytime from the top bar or bottom mobile dock.",
    tips: [
      "Ordering from multiple merchants? Your cart groups items cleanly by store so delivery fees stay transparent.",
      "Apply any active promo or discount code before proceeding to checkout.",
    ],
    Icon: ShoppingCart,
    accentClass: "bg-secondary/10 text-secondary",
  },
  {
    step: "Step 03",
    title: "Confirm Your Delivery Address",
    summary:
      "Sign in or create your customer account, then enter your delivery address and select a Google Maps suggestion to lock in accurate routing.",
    tips: [
      "Confirming an autocomplete address ensures accurate local rider dispatch or courier rates.",
      "Add a working phone/WhatsApp number so our rider or courier can reach you at the door.",
    ],
    Icon: MapPin,
    accentClass: "bg-tertiary/10 text-tertiary",
  },
  {
    step: "Step 04",
    title: "Choose Delivery & Pay Securely",
    summary:
      "Review live shipping options and totals in your local currency, then pay safely using supported debit/credit cards, mobile wallets, or local bank transfer.",
    tips: [
      "Your payment is held safely in escrow while the merchant prepares and dispatches your parcel.",
      "Instant order confirmation and receipt are sent straight to your email and account.",
    ],
    Icon: CreditCard,
    accentClass: "bg-primary/10 text-primary",
  },
  {
    step: "Step 05",
    title: "Track Dispatch to Your Doorstep",
    summary:
      "Follow every milestone in Account → Orders—from merchant packing and courier handoff to doorstep delivery.",
    tips: [
      "If you order from separate sellers, each parcel has its own live tracking status.",
      "Need help on the go? Tap the WhatsApp Care button on any screen with your order reference.",
    ],
    Icon: PackageCheck,
    accentClass: "bg-secondary/10 text-secondary",
  },
];

const DELIVERY_SCHEDULES = [
  {
    title: "Same-City & Local Rider Delivery",
    window: "24 – 48 Hours",
    detail:
      "Fast local dispatch for groceries, fresh staples, and everyday essentials within active rider zones.",
    Icon: Truck,
  },
  {
    title: "Nationwide Domestic Delivery",
    window: "1 – 3 Working Days",
    detail:
      "Tracked partner courier delivery across the UK and domestic operational regions.",
    Icon: Store,
  },
  {
    title: "Weekend & Friday Cutoff Rule",
    window: "Friday 6:00 PM Cutoff",
    detail:
      "Orders placed by Friday 6:00 PM qualify for Saturday delivery where available; later weekend orders dispatch Monday.",
    Icon: Clock,
  },
];

const BUYER_GUARANTEES = [
  {
    title: "Escrow Payment Protection",
    description:
      "Funds are only released to merchants after your order is fulfilled and delivered.",
    Icon: ShieldCheck,
  },
  {
    title: "Verified Merchants & Quality Checks",
    description:
      "Every storefront passes KYC verification and complies with food and product safety standards.",
    Icon: CheckCircle2,
  },
  {
    title: "24-Hour Perishable & Damage Support",
    description:
      "Report damaged or spoiled items with a photo within 24 hours of delivery for fast resolution.",
    Icon: HelpCircle,
  },
];

export default function HowToOrderPage() {
  return (
    <div className="w-full bg-background text-foreground">
      {/* ==================== HERO HEADER ==================== */}
      <section className="ayokah-about-hero relative overflow-hidden">
        <div className="ayokah-kente-strip" aria-hidden="true" />
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">

          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            How to Order on <span className="text-primary">Àyòkáh</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            From farm-fresh African groceries and spices to fashion and home
            services—order in five simple steps and track your delivery straight
            to your door.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/items"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
            >
              <ShoppingBag size={18} aria-hidden="true" />
              <span>Browse All Items</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link
              href="/faq"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 text-sm font-semibold text-foreground hover:bg-surface touch-manipulation"
            >
              <HelpCircle size={18} className="text-primary" aria-hidden="true" />
              <span>Delivery &amp; Payment FAQs</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== 5-STEP ORDER FLOW ==================== */}
      <section
        aria-labelledby="order-steps-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Step-by-Step
          </span>
          <h2
            id="order-steps-heading"
            className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            From cart to doorstep in 5 easy steps
          </h2>
        </div>

        <ol className="mt-8 space-y-4">
          {ORDER_STEPS.map(
            ({ step, title, summary, tips, Icon, accentClass }) => (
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
                      <span className="rounded-full bg-background px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary border border-border">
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
                      {tips.map((tip) => (
                        <li
                          key={tip}
                          className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90 sm:text-sm"
                        >
                          <CheckCircle2
                            size={16}
                            aria-hidden="true"
                            className="mt-0.5 shrink-0 text-primary"
                          />
                          <span>{tip}</span>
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

      {/* ==================== DELIVERY WINDOWS & CUTOFFS ==================== */}
      <section
        aria-labelledby="delivery-windows-heading"
        className="border-y border-border bg-surface py-10 sm:py-14"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Dispatch &amp; Timing
            </span>
            <h2
              id="delivery-windows-heading"
              className="mt-1.5 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
            >
              What to expect after checkout
            </h2>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
            {DELIVERY_SCHEDULES.map(({ title, window, detail, Icon }) => (
              <div
                key={title}
                className="rounded-2xl border border-border bg-background p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-secondary/10 px-3 py-1 text-xs font-bold text-secondary">
                    {window}
                  </span>
                </div>
                <h3 className="mt-4 font-heading text-base font-bold text-foreground">
                  {title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                  {detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== BUYER PROTECTION ==================== */}
      <section
        aria-labelledby="buyer-protection-heading"
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {BUYER_GUARANTEES.map(({ title, description, Icon }) => (
            <div
              key={title}
              className="rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon size={19} aria-hidden="true" />
              </div>
              <h2
                id={
                  title === BUYER_GUARANTEES[0].title
                    ? "buyer-protection-heading"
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

        {/* Bottom CTA */}
        <div className="mt-10 overflow-hidden rounded-3xl border border-border bg-secondary text-secondary-foreground">
          <div className="ayokah-kente-strip" aria-hidden="true" />
          <div className="flex flex-col gap-5 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-heading text-xl font-extrabold sm:text-2xl">
                Ready to place your first order?
              </h2>
              <p className="mt-1.5 text-sm opacity-90">
                Explore authentic groceries, pantry staples, fashion, and
                lifestyle services from verified merchants.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
              <Link
                href="/items"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
              >
                <span>Start Shopping</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/contact-us"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-secondary-foreground/25 px-6 text-sm font-semibold text-secondary-foreground hover:bg-secondary-foreground/10 touch-manipulation"
              >
                <span>Need Help Ordering?</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
