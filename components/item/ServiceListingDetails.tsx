import Link from "next/link";
import {
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  MapPin,
  MessageCircle,
  Star,
  Timer,
} from "lucide-react";
import { ListingWishlistButton } from "@/components/item/ListingPurchaseActions";
import { StartServiceChat } from "@/components/item/StartServiceChat";
import { serviceChatEnabled } from "@/services/serviceChat";
import type {
  ListingPricingModel,
  PublicListingDetail,
} from "@/services/listings";

const pricingLabels: Record<ListingPricingModel, string> = {
  FIXED: "Fixed price",
  HOURLY: "Hourly rate",
  DAILY: "Daily rate",
  PER_PROJECT: "Per project",
  QUOTE_BASED: "Quote based",
};

const deliveryLabels: Record<string, string> = {
  remote: "Remote",
  onsite: "On-site",
  hybrid: "Hybrid",
};

const dayLabels: Record<string, string> = {
  MONDAY: "Mon",
  TUESDAY: "Tue",
  WEDNESDAY: "Wed",
  THURSDAY: "Thu",
  FRIDAY: "Fri",
  SATURDAY: "Sat",
  SUNDAY: "Sun",
};

function formatTime(value: string): string {
  return /^\d{2}:\d{2}/.test(value) ? value.slice(0, 5) : value;
}

export function ServiceListingDetails({
  listing,
  price,
  regularPrice,
}: {
  listing: PublicListingDetail;
  price: string;
  regularPrice: string | null;
}) {
  const days = listing.available_days
    ?.map((day) => dayLabels[day.toUpperCase()] ?? day)
    .join(", ");
  const from = listing.available_from && formatTime(listing.available_from);
  const to = listing.available_to && formatTime(listing.available_to);
  const hours =
    from && to
      ? `${from} – ${to}`
      : from
        ? `From ${from}`
        : to
          ? `Until ${to}`
          : null;
  const details = [
    {
      label: "Service method",
      value: listing.delivery_method
        ? (deliveryLabels[listing.delivery_method.toLowerCase()] ??
          listing.delivery_method)
        : null,
      icon: MapPin,
    },
    {
      label: "Estimated delivery",
      value: listing.estimated_delivery_time,
      icon: Timer,
    },
    { label: "Listed days", value: days, icon: CalendarDays },
    { label: "Listed hours", value: hours, icon: Clock3 },
  ].filter((detail) => Boolean(detail.value));

  return (
    <section className="min-w-0" aria-labelledby="service-title">
      <div className="rounded-3xl border border-border bg-background p-5 shadow-sm sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <span className="stock-status-service">
            <BriefcaseBusiness size={14} aria-hidden="true" />
            Service
          </span>
          <ListingWishlistButton listingId={listing.id} />
        </div>

        <h1
          id="service-title"
          className="mt-4 font-heading text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
        >
          {listing.title}
        </h1>

        {listing.shop && (
          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="text-muted">By</span>
            <Link
              href={`/shop/${encodeURIComponent(listing.shop.slug)}`}
              className="font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {listing.shop.name}
            </Link>
            <span className="text-muted" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
              <Star
                size={15}
                className="fill-primary text-primary"
                aria-hidden="true"
              />
              {listing.shop.average_rating.toFixed(1)}
            </span>
            <span className="text-muted">
              {listing.shop.review_count.toLocaleString()}{" "}
              {listing.shop.review_count === 1 ? "review" : "reviews"}
            </span>
          </div>
        )}

        <div className="mt-6 rounded-2xl bg-primary/5 p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {listing.pricing_model
              ? pricingLabels[listing.pricing_model]
              : "Listed price"}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <p className="font-heading text-3xl font-bold text-primary sm:text-4xl">
              {price}
            </p>
            {listing.pricing_model === "HOURLY" && (
              <span className="text-sm text-muted">/ hour</span>
            )}
            {listing.pricing_model === "DAILY" && (
              <span className="text-sm text-muted">/ day</span>
            )}
            {regularPrice && (
              <span className="text-sm text-muted line-through">
                {regularPrice}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs leading-5 text-muted">
            Price and availability are agreed with the seller.
          </p>
        </div>

        {details.length > 0 && (
          <dl className="mt-5 grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
            {details.map((detail) => (
              <div
                key={detail.label}
                className="flex min-w-0 items-start gap-3 rounded-2xl border border-border bg-surface p-3.5"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <detail.icon size={17} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs text-muted">{detail.label}</dt>
                  <dd className="mt-1 wrap-break-word text-sm font-semibold text-foreground">
                    {detail.value}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        )}

        {serviceChatEnabled ? <StartServiceChat listingId={listing.id} /> : <div className="mt-5 flex items-start gap-3 rounded-2xl border border-border bg-surface px-4 py-4">
          <MessageCircle
            size={20}
            className="mt-0.5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-foreground">
              Chat with the seller
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">
              Messaging and booking are not available yet.
            </p>
          </div>
        </div>}
      </div>
    </section>
  );
}
