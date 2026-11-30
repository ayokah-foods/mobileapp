import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Cpu,
  HeartHandshake,
  Lightbulb,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  Users,
  Wrench,
} from "lucide-react";
import { Logo } from "@/components/common/Logo";

export const metadata: Metadata = {
  title: "About Àyòkáh Marketplace",
  description:
    "Your everyday convenience partner—connecting households and businesses with authentic African groceries, products, and trusted lifestyle services.",
  alternates: {
    canonical: "/about-us",
  },
};

const CORE_VALUES = [
  {
    title: "Customer & Merchant First",
    description:
      "Every platform decision, marketplace feature, and service revolves around empowering our buyers and sellers.",
    Icon: HeartHandshake,
    accentClass: "bg-primary/10 text-primary",
  },
  {
    title: "Integrity",
    description:
      "We uphold transparency, security, and strong ethical standards across our entire digital ecosystem.",
    Icon: ShieldCheck,
    accentClass: "bg-secondary/10 text-secondary",
  },
  {
    title: "Innovation",
    description:
      "Using modern marketplace technology to simplify how people trade, connect, and access everyday essentials.",
    Icon: Lightbulb,
    accentClass: "bg-tertiary/10 text-tertiary",
  },
];

const STRATEGIC_EDGE = [
  {
    title: "Tech-Driven Ecosystem",
    description:
      "Scalable multi-vendor infrastructure powered by modern web, mobile, and logistics technology.",
    Icon: Cpu,
  },
  {
    title: "Quality Assurance",
    description:
      "Verified merchants and strict standards across all digital storefronts and transactions.",
    Icon: ShieldCheck,
  },
  {
    title: "Community & Merchant Focus",
    description:
      "Empowering local vendors, small businesses, and entrepreneurs to reach wider audiences.",
    Icon: Users,
  },
  {
    title: "Multisector Strength",
    description:
      "A unified platform combining multi-vendor retail, grocery distribution, and lifestyle services.",
    Icon: Sparkles,
  },
  {
    title: "Fast Fulfillment",
    description:
      "Efficient, customer-centric delivery processes built for reliability, security, and trust.",
    Icon: Truck,
  },
];

const MARKETPLACE_HIGHLIGHTS = [
  "Vibrant multi-vendor storefronts and verified merchants",
  "Reliable local and international order fulfillment networks",
  "Secure digital payments and streamlined mobile checkout",
];

const SERVICES_HIGHLIGHTS = [
  "Trained and verified home cleaning, laundry, private chef & event pros",
  "Flexible packages tailored for busy homes and special occasions",
  "Fast response times with transparent, customer-friendly pricing",
];

export default function AboutPage() {
  return (
    <div className="w-full bg-background text-foreground">
      {/* ==================== HERO SECTION ==================== */}
      <section className="ayokah-about-hero relative overflow-hidden">
        <div className="ayokah-kente-strip" aria-hidden="true" />

        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Hero Copy */}
            <div className="lg:col-span-7">

              <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
                Your Everyday{" "}
                <span className="text-primary">Convenience Partner.</span>
              </h1>

              <blockquote className="mt-5 border-l-4 border-primary pl-4 text-base font-medium leading-relaxed text-foreground/90 sm:text-lg">
                “Àyòkáh Marketplace is a modern, people-focused food and
                service marketplace created to make everyday living simpler,
                faster, and more convenient.”
              </blockquote>

              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                Discover Africa&apos;s vibrant economy in one place—connecting
                households and businesses directly with trusted entrepreneurs
                offering authentic groceries, staples, fashion, crafts, and
                on-demand home services.
              </p>

              {/* Mobile-Friendly Action Buttons */}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/categories"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 touch-manipulation"
                >
                  <ShoppingBag size={18} aria-hidden="true" />
                  <span>Explore Marketplace</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>

                <Link
                  href="/become-a-seller"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 text-sm font-semibold text-foreground transition-colors hover:bg-surface touch-manipulation"
                >
                  <Store size={18} className="text-primary" aria-hidden="true" />
                  <span>Become a Seller</span>
                </Link>
              </div>
            </div>

            {/* Brand Showcase Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-border bg-background p-6 shadow-sm sm:p-8">
                <div className="flex items-center justify-between border-b border-border pb-5">
                  <Logo size="md" showTagline />
                  <span className="rounded-full bg-secondary/10 px-3 py-1 text-xs font-bold text-secondary">
                    All-in-One
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-border bg-surface p-4">
                    <p className="font-heading text-xl font-extrabold text-primary sm:text-2xl">
                      Verified
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Trusted merchants &amp; service pros
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-surface p-4">
                    <p className="font-heading text-xl font-extrabold text-secondary sm:text-2xl">
                      2-in-1
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Groceries, retail &amp; lifestyle services
                    </p>
                  </div>

                  <div className="col-span-2 rounded-2xl border border-border bg-surface p-4">
                    <p className="font-heading text-sm font-bold text-foreground">
                      Gateway to African Excellence
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      From farm-fresh produce and spices to fashion and home
                      care—built for families, individuals, and businesses.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== OUR STORY ==================== */}
      <section
        aria-labelledby="about-story-heading"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
      >
        <div className="rounded-3xl border border-border bg-surface p-6 sm:p-10">
          <div className="max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Our Story
            </span>
            <h2
              id="about-story-heading"
              className="mt-2 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
            >
              Redefining modern commerce accessibility with trust and excellence
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
              Àyòkáh Marketplace is a fast-growing digital commerce platform
              connecting buyers with quality food products, groceries, and
              lifestyle essentials across our operational markets. Built on
              technology, reliability, and convenience, we empower merchants and
              make everyday living easier for families, individuals, and
              businesses.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              From digital storefronts to seamless fulfillment networks, Àyòkáh
              bridges local entrepreneurs with everyday shoppers—giving buyers
              heritage, quality, and value while helping sellers reach new
              markets effortlessly.
            </p>
          </div>
        </div>
      </section>

      {/* ==================== VISION & MISSION ==================== */}
      <section
        aria-label="Vision and Mission"
        className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16"
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Vision Card */}
          <div className="relative overflow-hidden rounded-3xl border border-border bg-background p-6 sm:p-8">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Compass size={24} aria-hidden="true" />
            </div>
            <span className="mt-5 block text-xs font-bold uppercase tracking-wider text-primary">
              Our Vision
            </span>
            <h2 className="mt-1.5 font-heading text-xl font-bold text-foreground sm:text-2xl">
              Connected households, empowered merchants
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              To build the most trusted and seamless digital commerce ecosystem,
              empowering merchants and connecting every household to reliable
              lifestyle and everyday essentials.
            </p>
          </div>

          {/* Mission Card */}
          <div className="relative overflow-hidden rounded-3xl border border-border bg-background p-6 sm:p-8">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary/10 text-secondary">
              <Rocket size={24} aria-hidden="true" />
            </div>
            <span className="mt-5 block text-xs font-bold uppercase tracking-wider text-secondary">
              Our Mission
            </span>
            <h2 className="mt-1.5 font-heading text-xl font-bold text-foreground sm:text-2xl">
              Scaling digital trade through smart fulfillment
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              To scale digital trade and commerce through cutting-edge
              marketplace technology, reliable fulfillment networks, and
              unmatched convenience for buyers and sellers alike.
            </p>
          </div>
        </div>
      </section>

      {/* ==================== OUR BUSINESSES ==================== */}
      <section
        aria-labelledby="about-businesses-heading"
        className="border-y border-border bg-surface py-12 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Our Businesses
            </span>
            <h2
              id="about-businesses-heading"
              className="mt-2 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
            >
              Your all-in-one, easy-to-use platform
            </h2>
            <p className="mt-2 text-sm text-muted sm:text-base">
              Whether you are stocking your kitchen or booking trusted help at
              home, Àyòkáh brings retail and services together under one roof.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Business 1: Ayokah Marketplace */}
            <article className="flex flex-col justify-between rounded-3xl border border-border bg-background p-6 sm:p-8">
              <div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">
                  <Store size={16} aria-hidden="true" />
                  <span>Àyòkáh Marketplace</span>
                </div>

                <h3 className="mt-4 font-heading text-xl font-bold text-foreground sm:text-2xl">
                  Multi-Vendor Groceries, Retail &amp; FMCG
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-muted">
                  A multi-vendor digital commerce platform connecting buyers
                  with quality groceries, beverages, fashion, crafts, home
                  essentials, and FMCG products—supporting local and
                  international merchants with secure, verified transactions.
                </p>

                <ul className="mt-5 space-y-2.5">
                  {MARKETPLACE_HIGHLIGHTS.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-sm text-foreground/90"
                    >
                      <CheckCircle2
                        size={18}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-primary"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-border">
                <Link
                  href="/categories"
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline touch-manipulation"
                >
                  <span>Browse Marketplace Categories</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>

            {/* Business 2: Ayokah Services */}
            <article className="flex flex-col justify-between rounded-3xl border border-border bg-background p-6 sm:p-8">
              <div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-secondary/10 px-3 py-1.5 text-xs font-bold text-secondary">
                  <Wrench size={16} aria-hidden="true" />
                  <span>Àyòkáh Services</span>
                </div>

                <h3 className="mt-4 font-heading text-xl font-bold text-foreground sm:text-2xl">
                  Everyday Home &amp; Event Lifestyle Support
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-muted">
                  Àyòkáh Marketplace Services offers reliable lifestyle support
                  solutions including home cleaning, laundry, private chef, and
                  event support—delivered by vetted professionals for homes and
                  businesses alike.
                </p>

                <ul className="mt-5 space-y-2.5">
                  {SERVICES_HIGHLIGHTS.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-sm text-foreground/90"
                    >
                      <CheckCircle2
                        size={18}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-secondary"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-border">
                <Link
                  href="/contact-us"
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-secondary hover:underline touch-manipulation"
                >
                  <span>Inquire About Services</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ==================== CORE VALUES ==================== */}
      <section
        aria-labelledby="about-values-heading"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
      >
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            What Guides Us
          </span>
          <h2
            id="about-values-heading"
            className="mt-2 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            Our Core Values
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {CORE_VALUES.map(({ title, description, Icon, accentClass }) => (
            <div
              key={title}
              className="rounded-3xl border border-border bg-surface p-6 transition-colors hover:border-primary/40"
            >
              <div
                className={`flex size-12 items-center justify-center rounded-2xl ${accentClass}`}
              >
                <Icon size={22} aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-heading text-lg font-bold text-foreground">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== STRATEGIC EDGE ==================== */}
      <section
        aria-labelledby="about-edge-heading"
        className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16"
      >
        <div className="rounded-3xl border border-border bg-surface p-6 sm:p-10">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Why Àyòkáh
            </span>
            <h2
              id="about-edge-heading"
              className="mt-2 font-heading text-2xl font-extrabold text-foreground sm:text-3xl"
            >
              Our Strategic Edge
            </h2>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STRATEGIC_EDGE.map(({ title, description, Icon }) => (
              <div
                key={title}
                className="rounded-2xl border border-border bg-background p-5"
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
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== BOTTOM CTA BANNER ==================== */}
      <section
        aria-label="Join Àyòkáh"
        className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20"
      >
        <div className="overflow-hidden rounded-3xl border border-border bg-secondary text-secondary-foreground">
          <div className="ayokah-kente-strip" aria-hidden="true" />
          <div className="flex flex-col gap-6 p-6 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-heading text-2xl font-extrabold sm:text-3xl">
                Ready to shop or grow your business with Àyòkáh?
              </h2>
              <p className="mt-2 text-sm opacity-90 sm:text-base">
                Buyers, discover quality, heritage, and everyday value.
                Sellers, reach new customers and scale effortlessly.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
              <Link
                href="/"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
              >
                <span>Start Shopping</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>

              <Link
                href="/faq"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-secondary-foreground/25 px-6 text-sm font-semibold text-secondary-foreground hover:bg-secondary-foreground/10 touch-manipulation"
              >
                <span>Read FAQs</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
