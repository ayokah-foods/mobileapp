"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Search,
  ShoppingBag,
  Store,
  Truck,
  MessageCircle,
  Mail,
  X,
} from "lucide-react";
import { buildWhatsAppSupportUrl } from "@/lib/whatsappSupport";

export type FaqAudience = "customer" | "seller" | "rider";

export interface FaqEntry {
  id: string;
  audience: FaqAudience;
  topic: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqEntry[] = [
  // ==================== CUSTOMERS ====================
  {
    id: "cust-1",
    audience: "customer",
    topic: "Ordering & Products",
    question: "What can I buy on Àyòkáh?",
    answer:
      "You can shop authentic African groceries, grains, flours, spices, smoked fish, fresh and frozen staples, traditional fashion, beauty and personal care products, household goods, and local services from verified merchants.",
  },
  {
    id: "cust-2",
    audience: "customer",
    topic: "Ordering & Products",
    question: "Can I buy from multiple sellers in a single order?",
    answer:
      "Yes. Add items from different stores into your cart and check out once. Because each merchant packs their own items, products from separate sellers may arrive in separate parcels with individual tracking updates.",
  },
  {
    id: "cust-3",
    audience: "customer",
    topic: "Payments & Pricing",
    question: "Which payment methods and currencies are supported?",
    answer:
      "Àyòkáh supports major debit and credit cards, mobile wallets, and local bank payment options depending on your region. Prices are displayed clearly in your local currency before you confirm payment.",
  },
  {
    id: "cust-4",
    audience: "customer",
    topic: "Delivery & Tracking",
    question: "How long does delivery take?",
    answer:
      "Local same-city deliveries typically arrive within 24 to 48 hours. Nationwide UK or domestic deliveries usually take 1 to 3 working days, while international diaspora shipments take 3 to 7 working days depending on customs clearance.",
  },
  {
    id: "cust-5",
    audience: "customer",
    topic: "Delivery & Tracking",
    question: "What happens if I order on Friday evening or over the weekend?",
    answer:
      "Orders placed before 6:00 PM on Friday are scheduled for Saturday dispatch where available. Orders submitted after 6:00 PM on Friday or during the weekend are queued for Monday courier pickup.",
  },
  {
    id: "cust-6",
    audience: "customer",
    topic: "Delivery & Tracking",
    question: "How do I track my order?",
    answer:
      "Open Account → Orders in the app or visit the Track Order page using your order reference. You will see live status milestones from merchant packing through rider pickup to doorstep delivery.",
  },
  {
    id: "cust-7",
    audience: "customer",
    topic: "Returns & Refunds",
    question: "What is your return and refund policy?",
    answer:
      "Non-perishable items can be returned within 7 days of delivery in unused, original packaging. For perishable groceries or damaged items, report the issue with clear photos within 24 hours of delivery so we can arrange a refund or replacement.",
  },
  {
    id: "cust-8",
    audience: "customer",
    topic: "Account & Support",
    question: "How do I reach customer care quickly?",
    answer:
      "Tap the floating WhatsApp chat icon on your screen at any time—it automatically shares the page or product you are viewing so our support team can help right away. You can also email support@ayokah.co.uk.",
  },

  // ==================== SELLERS ====================
  {
    id: "sell-1",
    audience: "seller",
    topic: "Getting Started",
    question: "How do I open a store on Àyòkáh?",
    answer:
      "Create an account, switch to Seller onboarding, complete your Shop Setup (store name, description, pickup address, and logo), and submit your KYC verification documents. Once approved, your listings go live immediately.",
  },
  {
    id: "sell-2",
    audience: "seller",
    topic: "Getting Started",
    question: "What documents are required for seller KYC verification?",
    answer:
      "Individual merchants need a valid government-issued photo ID and proof of pickup address. Registered businesses should also provide business registration details and matching settlement bank account information.",
  },
  {
    id: "sell-3",
    audience: "seller",
    topic: "Catalog & Inventory",
    question: "How should I list food, spices, and perishable products?",
    answer:
      "Include accurate net weights (kg, g, ml, or litres), clear photos on a clean background, storage instructions, allergy notes, and up-to-date stock counts so buyers know exactly what they are ordering.",
  },
  {
    id: "sell-4",
    audience: "seller",
    topic: "Orders & Packaging",
    question: "How do courier pickups work when I receive an order?",
    answer:
      "When an order comes in, confirm and pack it before the daily dispatch cutoff. Seal liquids and spices in leak-proof packaging, attach the generated shipping label, and hand the parcel to the assigned Àyòkáh rider or partner courier.",
  },
  {
    id: "sell-5",
    audience: "seller",
    topic: "Payouts & Fees",
    question: "When and how do I get paid for completed orders?",
    answer:
      "Funds are held safely in escrow while the order is in transit. Once delivery is confirmed and the inspection window clears, your net earnings (minus the standard platform commission) are released directly to your verified bank account.",
  },
  {
    id: "sell-6",
    audience: "seller",
    topic: "Policies & Compliance",
    question: "Are there restricted or prohibited items on Àyòkáh?",
    answer:
      "Yes. Counterfeit goods, expired consumables, unlabeled medicinal claims, hazardous materials, and items restricted by UK or local customs regulations are strictly prohibited and will be removed.",
  },

  // ==================== RIDERS ====================
  {
    id: "rider-1",
    audience: "rider",
    topic: "Onboarding & Requirements",
    question: "How do I register as an Àyòkáh delivery rider?",
    answer:
      "Apply through the Rider onboarding portal with your government ID, valid rider's license (for motorbikes or vans), vehicle registration, proof of insurance, and smartphone details. Our logistics team reviews applications within 48 hours.",
  },
  {
    id: "rider-2",
    audience: "rider",
    topic: "Onboarding & Requirements",
    question: "What equipment do I need before taking deliveries?",
    answer:
      "You need an Android or iOS smartphone with mobile data and GPS enabled, a roadworthy bicycle, motorbike, or van, and a clean insulated thermal delivery bag to keep groceries and fresh foods safe.",
  },
  {
    id: "rider-3",
    audience: "rider",
    topic: "Deliveries & Handoffs",
    question: "How are pickup and drop-off deliveries assigned?",
    answer:
      "Available pickup requests appear in your rider dashboard based on your active zone and vehicle capacity. Accept a job, navigate to the merchant pickup point, verify the parcel code, and complete the customer drop-off.",
  },
  {
    id: "rider-4",
    audience: "rider",
    topic: "Deliveries & Handoffs",
    question: "What if a customer is unreachable at the delivery address?",
    answer:
      "Attempt to call and message the customer through the order screen, wait at least 10 minutes at the drop-off pin, and contact Àyòkáh dispatch support before returning the parcel to the merchant or hub.",
  },
  {
    id: "rider-5",
    audience: "rider",
    topic: "Earnings & Payouts",
    question: "How are rider delivery fees calculated and paid?",
    answer:
      "You earn a base pickup fee plus distance-based mileage and peak-hour bonuses where applicable. Completed trip earnings are tallied in your wallet and paid out on your scheduled payout cycle with zero hidden deductions.",
  },
];

const AUDIENCE_TABS: Array<{
  key: "all" | FaqAudience;
  label: string;
  Icon?: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  { key: "all", label: "All Questions" },
  { key: "customer", label: "Customers", Icon: ShoppingBag },
  { key: "seller", label: "Sellers", Icon: Store },
  { key: "rider", label: "Riders", Icon: Truck },
];

const SECTION_META: Record<
  FaqAudience,
  {
    title: string;
    subtitle: string;
    Icon: React.ComponentType<{ size?: number; className?: string }>;
  }
> = {
  customer: {
    title: "For Customers",
    subtitle: "Shopping, payments, tracking, and returns on Àyòkáh.",
    Icon: ShoppingBag,
  },
  seller: {
    title: "For Sellers & Merchants",
    subtitle: "Store setup, product listings, dispatch cutoffs, and payouts.",
    Icon: Store,
  },
  rider: {
    title: "For Riders & Delivery Partners",
    subtitle: "Rider onboarding, pickup rules, drop-offs, and trip payouts.",
    Icon: Truck,
  },
};

export function FaqSection() {
  // Strictly one FAQ item open at a time across the entire page
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);
  const [activeTab, setActiveTab] = useState<"all" | FaqAudience>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const handleToggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchesTab = activeTab === "all" || item.audience === activeTab;
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q)
      );
    });
  }, [activeTab, searchQuery]);

  const audiencesToRender: FaqAudience[] =
    activeTab === "all" ? ["customer", "seller", "rider"] : [activeTab];

  const whatsappUrl = buildWhatsAppSupportUrl({
    pathname: "/faq",
    pageTitle: "Àyòkáh Help & FAQ",
  });

  return (
    <div className="w-full">
      {/* Branded Hero Header */}
      <section className="ayokah-hero-surface w-full">
        <div className="ayokah-kente-strip" aria-hidden="true" />
        <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 text-center">
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
            Help Centre &amp; FAQ
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            How can we help you today?
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-muted sm:text-base">
            Clear answers for customers shopping from the roots of Africa,
            merchants growing their stores, and riders delivering every parcel.
          </p>

          {/* Search Input */}
          <div className="mx-auto mt-6 max-w-xl">
            <div className="relative flex items-center">
              <Search
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 text-muted"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search deliveries, payouts, returns, rider onboarding..."
                aria-label="Search frequently asked questions"
                className="min-h-12 w-full rounded-2xl border border-border bg-background pl-11 pr-10 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 inline-flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Role Filter Pills */}
          <div
            role="tablist"
            aria-label="Filter FAQ by role"
            className="mt-6 flex flex-wrap items-center justify-center gap-2"
          >
            {AUDIENCE_TABS.map(({ key, label, Icon }) => {
              const selected = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(key)}
                  className={[
                    "inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors touch-manipulation",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:bg-surface",
                  ].join(" ")}
                >
                  {Icon && <Icon size={16} aria-hidden="true" />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Accordion Sections */}
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 space-y-10">
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="font-heading text-lg font-bold text-foreground">
              No matching questions found
            </p>
            <p className="mt-1 text-sm text-muted">
              Try a shorter keyword or reach out directly to our support team.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveTab("all");
              }}
              className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Reset filters
            </button>
          </div>
        ) : (
          audiencesToRender.map((audience) => {
            const sectionItems = filteredItems.filter(
              (item) => item.audience === audience
            );
            if (sectionItems.length === 0) return null;

            const { title, subtitle, Icon } = SECTION_META[audience];

            return (
              <section
                key={audience}
                aria-labelledby={`faq-heading-${audience}`}
                className="space-y-4"
              >
                {/* Section Banner */}
                <div className="flex items-start gap-3 border-b border-border pb-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <h2
                      id={`faq-heading-${audience}`}
                      className="font-heading text-xl font-bold text-foreground sm:text-2xl"
                    >
                      {title}
                    </h2>
                    <p className="text-xs text-muted sm:text-sm">{subtitle}</p>
                  </div>
                </div>

                {/* Single-Open Accordion List */}
                <div className="space-y-3">
                  {sectionItems.map((item) => {
                    const isOpen = openId === item.id;
                    const panelId = `faq-panel-${item.id}`;
                    const buttonId = `faq-button-${item.id}`;

                    return (
                      <div
                        key={item.id}
                        className={[
                          "overflow-hidden rounded-2xl border transition-colors",
                          isOpen
                            ? "border-primary bg-surface"
                            : "border-border bg-background hover:bg-surface/60",
                        ].join(" ")}
                      >
                        <h3>
                          <button
                            id={buttonId}
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() => handleToggle(item.id)}
                            className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3.5 text-left sm:px-5 touch-manipulation"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="block text-[11px] font-semibold uppercase tracking-wider text-primary">
                                {item.topic}
                              </span>
                              <span className="mt-0.5 block font-heading text-sm font-bold text-foreground sm:text-base">
                                {item.question}
                              </span>
                            </div>

                            <span
                              aria-hidden="true"
                              className={[
                                "flex size-8 shrink-0 items-center justify-center rounded-full border transition-transform duration-200",
                                isOpen
                                  ? "rotate-180 border-primary bg-primary text-primary-foreground"
                                  : "border-border bg-background text-muted",
                              ].join(" ")}
                            >
                              <ChevronDown size={16} />
                            </span>
                          </button>
                        </h3>

                        {isOpen && (
                          <div
                            id={panelId}
                            role="region"
                            aria-labelledby={buttonId}
                            className="border-t border-border/70 px-4 pb-4 pt-3 text-sm leading-relaxed text-muted sm:px-5"
                          >
                            {item.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })
        )}

        {/* Direct Support Callout */}
        <section
          aria-label="Still need help"
          className="rounded-2xl border border-border bg-surface p-6 sm:p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground sm:text-xl">
              Still have a question?
            </h2>
            <p className="mt-1 text-sm text-muted">
              Chat with our support team on WhatsApp or send us an email.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>WhatsApp Care</span>
            </a>

            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground hover:bg-surface touch-manipulation"
            >
              <Mail size={18} aria-hidden="true" />
              <span>Contact Us</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
