import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  BriefcaseBusiness,
  CircleHelp,
  Store,
} from "lucide-react";

const WHATSAPP_SUPPORT =
  "https://wa.me/2349018954943?text=Hi%20%C3%80y%C3%B2k%C3%A1h%20team!%20I%20would%20like%20to%20know%20about%20selling%20on%20%C3%80y%C3%B2k%C3%A1h.";
const SELLER_FEES_PATH = "/seller-fees";

export const metadata: Metadata = {
  title: "Become a seller",
  description:
    "Bring your African products or services to Àyòkáh and connect with communities across the UK, Africa and the diaspora.",
  alternates: { canonical: "/become-a-seller" },
  openGraph: {
    type: "website",
    url: "/become-a-seller",
    title: "Become a seller on Àyòkáh",
    description:
      "Bring your products or services to a marketplace built around African creativity and community.",
  },
};

const sellerBenefits = [
  {
    title: "Products and services belong here",
    description:
      "Showcase the goods you make or source, or tell customers about the service you provide.",
    icon: Boxes,
  },
  {
    title: "Give your shop a clear home",
    description:
      "Build a storefront and bring your listings together in one place customers can browse.",
    icon: Store,
  },
  {
    title: "Keep your offer in your hands",
    description:
      "Add photos, descriptions, prices and availability so shoppers understand exactly what you offer.",
    icon: BadgeCheck,
  },
];

const sellerSteps = [
  {
    number: "01",
    title: "Create your seller account",
    description: "Register with your details and choose the seller account type.",
  },
  {
    number: "02",
    title: "Set up your shop",
    description: "Introduce your business and the products or services you provide.",
  },
  {
    number: "03",
    title: "Add your first listing",
    description: "Use clear photos, accurate details and a price customers can trust.",
  },
];

export default function BecomeASellerPage() {
  return (
    <div className="space-y-10">
      <section aria-labelledby="seller-hero-heading">
        <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
          <BriefcaseBusiness size={14} aria-hidden="true" />
          Sell on Àyòkáh
        </p>
        <h1
          id="seller-hero-heading"
          className="mt-5 font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl"
        >
          Let more people discover what you do best.
        </h1>
        <p className="mt-4 text-base leading-7 text-muted">
          Àyòkáh brings products and services together for communities across
          the UK, Africa and the diaspora. Give your work a storefront and help
          the right customers find it.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/register?role=seller"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Register to sell
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-background px-5 font-semibold text-foreground transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Already a seller? Sign in
          </Link>
        </div>
        <p className="mt-3 text-xs leading-5 text-muted">
          Want to understand the costs before you register?{" "}
          <Link
            href={SELLER_FEES_PATH}
            className="font-semibold text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
          >
            View seller fees
          </Link>
          . You can also ask our team about payouts or delivery on{" "}
          <a
            href={WHATSAPP_SUPPORT}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
          >
            WhatsApp
          </a>
          .
        </p>
      </section>

      <section aria-labelledby="seller-benefits-heading">
        <div className="mb-4">
          <h2
            id="seller-benefits-heading"
            className="font-heading text-xl font-bold text-foreground"
          >
            A marketplace for what you make and do
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Start with the things sellers need most: a place to present their
            work, explain its value and keep listings organised.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {sellerBenefits.map(({ title, description, icon: Icon }) => (
            <article
              key={title}
              className="rounded-2xl border border-border bg-surface p-4"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon size={19} aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-sm font-bold text-foreground">{title}</h3>
              <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="seller-steps-heading">
        <h2
          id="seller-steps-heading"
          className="font-heading text-xl font-bold text-foreground"
        >
          Your first steps
        </h2>
        <ol className="mt-4 space-y-3">
          {sellerSteps.map((step) => (
            <li
              key={step.number}
              className="flex gap-4 rounded-2xl border border-border bg-background p-4"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {step.number}
              </span>
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs leading-5 text-muted">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="seller-questions-heading">
        <h2
          id="seller-questions-heading"
          className="flex items-center gap-2 font-heading text-xl font-bold text-foreground"
        >
          <CircleHelp size={20} className="text-primary" aria-hidden="true" />
          Before you get started
        </h2>
        <div className="mt-4 divide-y divide-border rounded-2xl border border-border bg-background px-4">
          <details className="group py-4">
            <summary className="cursor-pointer list-none pr-6 text-sm font-semibold text-foreground marker:hidden focus-visible:outline-2 focus-visible:outline-primary">
              Can I sell a service as well as a product?
            </summary>
            <p className="mt-2 text-sm leading-6 text-muted">
              Yes. Àyòkáh supports both product and service listings. Choose
              the listing type that accurately describes what you offer.
            </p>
          </details>
          <details className="group py-4">
            <summary className="cursor-pointer list-none pr-6 text-sm font-semibold text-foreground marker:hidden focus-visible:outline-2 focus-visible:outline-primary">
              What should I prepare before creating a listing?
            </summary>
            <p className="mt-2 text-sm leading-6 text-muted">
              Have a clear title, honest description, price and good-quality
              photos ready. Accurate details help customers make confident
              decisions.
            </p>
          </details>
          <details className="group py-4">
            <summary className="cursor-pointer list-none pr-6 text-sm font-semibold text-foreground marker:hidden focus-visible:outline-2 focus-visible:outline-primary">
              Where can I see the seller fees?
            </summary>
            <p className="mt-2 text-sm leading-6 text-muted">
              Visit the seller fees page for a clear breakdown of the charges
              that apply before you start listing.
            </p>
            <Link
              href={SELLER_FEES_PATH}
              className="mt-2 inline-flex min-h-10 items-center font-semibold text-primary underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-primary"
            >
              View seller fees
            </Link>
            <p className="mt-2 text-sm leading-6 text-muted">
              For payout or delivery questions,{" "}
              <a
                href={WHATSAPP_SUPPORT}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-primary"
              >
                message Àyòkáh support
              </a>
              .
            </p>
          </details>
        </div>
      </section>

      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:flex sm:items-center sm:justify-between sm:gap-5">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Ready to put your work in front of new customers?
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Start your seller registration and take the next step for your shop.
          </p>
        </div>
        <Link
          href="/register?role=seller"
          className="mt-4 inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:mt-0"
        >
          Get started
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
