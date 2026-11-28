"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { BadgePercent, Plus, Tag } from "lucide-react";
import toast from "react-hot-toast";
import { Button, SelectDropdown, TextArea, TextInput } from "@/components/common";
import {
  createSellerPromotion,
  fetchSellerPromotions,
  updateSellerPromotion,
  type PromotionCampaign,
  type PromotionCampaignPayload,
  type PromotionDiscountType,
  type PromotionListing,
} from "@/services/promotions";
import {
  fetchSellerListings,
  type SellerListing,
} from "@/services/listings";

const LISTING_PAGE_SIZE = 50;
const MAX_ELIGIBLE_LISTINGS = 100;

interface CampaignForm {
  campaignName: string;
  promoCode: string;
  description: string;
  discountType: PromotionDiscountType;
  discountValue: string;
  minimumSubtotal: string;
  maxRedemptions: string;
  startsAt: string;
  endsAt: string;
  isEnabled: boolean;
  listingIds: number[];
}

function localDateTimeValue(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  return error instanceof Error
    ? error.message
    : "The campaign could not be saved. Please try again.";
}

function createEmptyForm(): CampaignForm {
  const start = new Date();
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    campaignName: "",
    promoCode: "",
    description: "",
    discountType: "percentage",
    discountValue: "",
    minimumSubtotal: "0",
    maxRedemptions: "",
    startsAt: localDateTimeValue(start),
    endsAt: localDateTimeValue(end),
    isEnabled: true,
    listingIds: [],
  };
}

function toPayload(form: CampaignForm): PromotionCampaignPayload {
  return {
    campaign_name: form.campaignName.trim(),
    campaign_type: "promo_code",
    promo_code: form.promoCode.trim().toUpperCase(),
    description: form.description.trim() || null,
    discount_type: form.discountType,
    discount_value: Number(form.discountValue),
    minimum_subtotal: Number(form.minimumSubtotal),
    max_redemptions: form.maxRedemptions
      ? Number(form.maxRedemptions)
      : null,
    starts_at: new Date(form.startsAt).toISOString(),
    ends_at: new Date(form.endsAt).toISOString(),
    is_enabled: form.isEnabled,
    listing_ids: form.listingIds,
  };
}

function campaignStatus(campaign: PromotionCampaign): string {
  const now = Date.now();
  if (!campaign.is_enabled) return "Disabled";
  if (new Date(campaign.starts_at).getTime() > now) return "Scheduled";
  if (new Date(campaign.ends_at).getTime() < now) return "Ended";
  return "Active";
}

function formatDiscount(campaign: PromotionCampaign, currency: string): string {
  if (campaign.discount_type === "percentage") {
    return `${campaign.discount_value}% off`;
  }
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(campaign.discount_value);
}

export default function SellerPromotionsPage({
  view = "campaigns",
}: {
  view?: "campaigns" | "new";
}) {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<PromotionCampaign[]>([]);
  const [listings, setListings] = useState<SellerListing[]>([]);
  const [listingTotal, setListingTotal] = useState(0);
  const [nextListingOffset, setNextListingOffset] = useState(0);
  const [selectedListingTitles, setSelectedListingTitles] = useState<
    Record<number, string>
  >({});
  const [form, setForm] = useState<CampaignForm>(createEmptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(view === "new");
  const [loading, setLoading] = useState(true);
  const [loadingListings, setLoadingListings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const currency = listings[0]?.currency ?? "GBP";
  const listingOptions = useMemo(
    () =>
      listings.filter((listing) => listing.status === "ACTIVE"),
    [listings],
  );
  const selectedTitles = form.listingIds.map(
    (id) => selectedListingTitles[id] ?? `Listing #${id}`,
  );

  useEffect(() => {
    let active = true;
    const campaignsRequest =
      view === "campaigns" ? fetchSellerPromotions() : Promise.resolve([]);
    Promise.all([
      campaignsRequest,
      fetchSellerListings({ limit: LISTING_PAGE_SIZE, offset: 0, status: "ACTIVE" }),
    ])
      .then(([campaignData, listingPage]) => {
        if (!active) return;
        setCampaigns(campaignData);
        setListings(listingPage.items);
        setListingTotal(listingPage.total);
        setNextListingOffset(listingPage.items.length);
        setSelectedListingTitles(
          Object.fromEntries(
            listingPage.items.map((listing) => [listing.id, listing.title]),
          ),
        );
      })
      .catch((error: unknown) => {
        if (active) setPageError(errorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadAttempt, view]);

  const loadMoreListings = async () => {
    setLoadingListings(true);
    setFormError(null);
    try {
      const page = await fetchSellerListings({
        limit: LISTING_PAGE_SIZE,
        offset: nextListingOffset,
        status: "ACTIVE",
      });
      setListings((current) => [...current, ...page.items]);
      setNextListingOffset((offset) => offset + page.items.length);
      setListingTotal(page.total);
      setSelectedListingTitles((current) => ({
        ...current,
        ...Object.fromEntries(
          page.items.map((listing) => [listing.id, listing.title]),
        ),
      }));
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setLoadingListings(false);
    }
  };

  const editCampaign = (campaign: PromotionCampaign) => {
    const campaignListings: PromotionListing[] = campaign.listings;
    setSelectedListingTitles((current) => ({
      ...current,
      ...Object.fromEntries(
        campaignListings.map((listing) => [listing.id, listing.title]),
      ),
    }));
    setForm({
      campaignName: campaign.campaign_name,
      promoCode: campaign.promo_code,
      description: campaign.description ?? "",
      discountType: campaign.discount_type,
      discountValue: String(campaign.discount_value),
      minimumSubtotal: String(campaign.minimum_subtotal),
      maxRedemptions:
        campaign.max_redemptions === null
          ? ""
          : String(campaign.max_redemptions),
      startsAt: localDateTimeValue(campaign.starts_at),
      endsAt: localDateTimeValue(campaign.ends_at),
      isEnabled: campaign.is_enabled,
      listingIds: campaignListings.map((listing) => listing.id),
    });
    setEditingId(campaign.id);
    setFormError(null);
    setFormOpen(true);
  };

  const toggleListing = (listing: SellerListing, checked: boolean) => {
    if (
      checked &&
      !form.listingIds.includes(listing.id) &&
      form.listingIds.length >= MAX_ELIGIBLE_LISTINGS
    ) {
      setFormError(
        `A campaign can target up to ${MAX_ELIGIBLE_LISTINGS} listings.`,
      );
      return;
    }
    setFormError(null);
    setForm((current) => ({
      ...current,
      listingIds: checked
        ? [...new Set([...current.listingIds, listing.id])]
        : current.listingIds.filter((id) => id !== listing.id),
    }));
    setSelectedListingTitles((current) => ({
      ...current,
      [listing.id]: listing.title,
    }));
  };

  const selectAllLoadedListings = () => {
    const listingIds = listingOptions.map((listing) => listing.id);
    const selectedIds = new Set(form.listingIds);
    const availableSlots = MAX_ELIGIBLE_LISTINGS - selectedIds.size;
    const unselectedIds = listingIds.filter((id) => !selectedIds.has(id));
    const addedIds = unselectedIds.slice(0, availableSlots);

    setForm((current) => ({
      ...current,
      listingIds: [...current.listingIds, ...addedIds],
    }));
    setFormError(
      addedIds.length < unselectedIds.length
        ? `A campaign can target up to ${MAX_ELIGIBLE_LISTINGS} listings. Select fewer listings to include the rest.`
        : null,
    );
  };

  const clearListingSelection = () => {
    setForm((current) => ({ ...current, listingIds: [] }));
    setFormError(null);
  };

  const submitCampaign = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (form.listingIds.length === 0) {
      setFormError("Select at least one listing for this campaign.");
      return;
    }
    if (form.discountType === "percentage" && Number(form.discountValue) > 100) {
      setFormError("Percentage discounts cannot exceed 100%.");
      return;
    }
    setSaving(true);
    try {
      const payload = toPayload(form);
      const saved = editingId
        ? await updateSellerPromotion(editingId, payload)
        : await createSellerPromotion(payload);
      if (view === "campaigns") {
        setCampaigns((current) =>
          current.map((campaign) =>
            campaign.id === saved.id ? saved : campaign,
          ),
        );
      }
      setFormOpen(false);
      setEditingId(null);
      toast.success(editingId ? "Campaign updated." : "Campaign created.");
      if (view === "new") router.replace("/seller/promotions");
    } catch (error) {
      const message = errorMessage(error);
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const toggleCampaign = async (campaign: PromotionCampaign) => {
    setPageError(null);
    try {
      const updated = await updateSellerPromotion(campaign.id, {
        campaign_name: campaign.campaign_name,
        campaign_type: campaign.campaign_type,
        promo_code: campaign.promo_code,
        description: campaign.description,
        discount_type: campaign.discount_type,
        discount_value: campaign.discount_value,
        minimum_subtotal: campaign.minimum_subtotal,
        max_redemptions: campaign.max_redemptions,
        starts_at: campaign.starts_at,
        ends_at: campaign.ends_at,
        is_enabled: !campaign.is_enabled,
        listing_ids: campaign.listings.map((listing) => listing.id),
      });
      setCampaigns((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast.success(updated.is_enabled ? "Campaign enabled." : "Campaign disabled.");
    } catch (error) {
      const message = errorMessage(error);
      setPageError(message);
      toast.error(message);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-primary">Seller tools</p>
          <h1 className="mt-1 font-heading text-2xl font-bold text-foreground sm:text-3xl">
            {view === "new" ? "Add new campaign" : "Promotions"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            {view === "new"
              ? "Create a promo code for selected listings. Discounts apply to eligible item totals only; delivery fees are excluded."
              : "Manage promo codes for selected listings. Discounts apply to eligible item totals only; delivery fees are excluded."}
          </p>
        </div>
        {view === "new" ? (
          <Link
            href="/seller/promotions"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-surface"
          >
            Back to campaigns
          </Link>
        ) : (
          <Link
            href="/seller/promotions/new"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            <Plus size={18} aria-hidden="true" />
            New campaign
          </Link>
        )}
      </header>

      {pageError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-foreground">{pageError}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setLoading(true);
              setPageError(null);
              setLoadAttempt((attempt) => attempt + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}

      {formOpen && (
        <section className="rounded-2xl border border-border bg-background p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BadgePercent size={21} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground">
                {editingId ? "Edit campaign" : "Create a campaign"}
              </h2>
              <p className="mt-1 text-sm text-muted">
                Campaign type: Promo code
              </p>
            </div>
          </div>

          <form onSubmit={submitCampaign} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Campaign name"
                value={form.campaignName}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    campaignName: event.target.value,
                  }))
                }
                maxLength={120}
                required
                placeholder="Black Friday Sale"
              />
              <TextInput
                label="Promo code"
                value={form.promoCode}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    promoCode: event.target.value.toUpperCase(),
                  }))
                }
                maxLength={40}
                minLength={3}
                pattern="[A-Za-z0-9_-]{3,40}"
                required
                placeholder="BFS10"
                autoCapitalize="characters"
                helperText="Letters, numbers, hyphens, and underscores."
              />
            </div>
            <TextArea
              label="Description (optional)"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              maxLength={500}
              rows={3}
              placeholder="Internal reference for this campaign"
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
              <SelectDropdown
                label="Discount type"
                value={form.discountType}
                options={[
                  { value: "percentage", label: "Percentage" },
                  { value: "fixed", label: "Fixed amount" },
                ]}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    discountType:
                      event.target.value === "fixed" ? "fixed" : "percentage",
                  }))
                }
              />
              <TextInput
                label={`Discount value (${form.discountType === "percentage" ? "%" : currency})`}
                type="number"
                min="0.01"
                max={form.discountType === "percentage" ? "100" : undefined}
                step="0.01"
                value={form.discountValue}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    discountValue: event.target.value,
                  }))
                }
                required
              />
              <TextInput
                label={`Minimum eligible subtotal (${currency})`}
                type="number"
                min="0"
                step="0.01"
                value={form.minimumSubtotal}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    minimumSubtotal: event.target.value,
                  }))
                }
                helperText="Counts selected item prices, excluding delivery."
                required
              />
              <TextInput
                label="Maximum redemptions"
                type="number"
                min="1"
                step="1"
                value={form.maxRedemptions}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    maxRedemptions: event.target.value,
                  }))
                }
                helperText="Leave blank for no campaign-wide limit."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Starts at"
                type="datetime-local"
                value={form.startsAt}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    startsAt: event.target.value,
                  }))
                }
                required
              />
              <TextInput
                label="Ends at"
                type="datetime-local"
                value={form.endsAt}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    endsAt: event.target.value,
                  }))
                }
                required
              />
            </div>

            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-foreground">
                Eligible listings
              </legend>
              <p className="text-xs text-muted">
                Choose all loaded listings or select them individually. The
                displayed price is used for the discount; minimum eligible
                subtotal applies to the combined selected items.
              </p>
              {listingOptions.length ? (
                <>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={selectAllLoadedListings}
                      disabled={
                        listingOptions.every((listing) =>
                          form.listingIds.includes(listing.id),
                        ) || form.listingIds.length >= MAX_ELIGIBLE_LISTINGS
                      }
                    >
                      Select all loaded ({listingOptions.length})
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={clearListingSelection}
                      disabled={form.listingIds.length === 0}
                    >
                      Clear selection
                    </Button>
                  </div>
                  <div className="grid max-h-72 gap-2 overflow-y-auto rounded-xl border border-border p-3 sm:grid-cols-2">
                    {listingOptions.map((listing) => (
                      <label
                        key={listing.id}
                        className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm text-foreground hover:bg-surface"
                      >
                        <input
                          type="checkbox"
                          checked={form.listingIds.includes(listing.id)}
                          onChange={(event) =>
                            toggleListing(listing, event.target.checked)
                          }
                          className="size-4 shrink-0 accent-primary"
                        />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">
                            {listing.title}
                          </span>
                          <span className="text-xs text-muted">
                            {listing.currency} {listing.sales_price ?? listing.regular_price}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-muted">
                    Up to {MAX_ELIGIBLE_LISTINGS} listings may be selected per
                    campaign. “Select all loaded” includes listings currently
                    loaded above; use “Load more listings” to add another page.
                  </p>
                </>
              ) : (
                <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">
                  No active listings are available for this campaign.
                </p>
              )}
              {nextListingOffset < listingTotal && (
                <Button
                  type="button"
                  variant="outline"
                  loading={loadingListings}
                  onClick={() => void loadMoreListings()}
                >
                  Load more listings
                </Button>
              )}
              {selectedTitles.length > 0 && (
                <div className="flex flex-wrap gap-2" aria-label="Selected listings">
                  {form.listingIds.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          listingIds: current.listingIds.filter(
                            (listingId) => listingId !== id,
                          ),
                        }))
                      }
                      className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border bg-surface px-3 text-xs font-medium text-foreground hover:border-primary/40"
                      aria-label={`Remove ${selectedListingTitles[id] ?? `listing ${id}`} from campaign`}
                    >
                      {selectedListingTitles[id] ?? `Listing #${id}`}
                      <span aria-hidden="true">×</span>
                    </button>
                  ))}
                </div>
              )}
            </fieldset>

            <label className="flex min-h-11 items-center gap-3 text-sm font-medium text-foreground">
              <input
                type="checkbox"
                checked={form.isEnabled}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    isEnabled: event.target.checked,
                  }))
                }
                className="size-4 accent-primary"
              />
              Campaign is enabled
            </label>

            {formError && (
              <p role="alert" className="text-sm font-medium text-tertiary">
                {formError}
              </p>
            )}
            <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setFormOpen(false);
                  setEditingId(null);
                  setFormError(null);
                  if (view === "new") router.push("/seller/promotions");
                }}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {editingId ? "Save changes" : "Create campaign"}
              </Button>
            </div>
          </form>
        </section>
      )}

      {view === "campaigns" && (
      <section aria-labelledby="campaign-list-title" className="space-y-4">
        <div>
          <h2
            id="campaign-list-title"
            className="font-heading text-xl font-bold text-foreground"
          >
            Your campaigns
          </h2>
          <p className="mt-1 text-sm text-muted">
            Redemptions are counted when payment succeeds.
          </p>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-border bg-background p-6 text-sm text-muted">
            Loading campaigns…
          </div>
        ) : campaigns.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {campaigns.map((campaign) => (
              <article
                key={campaign.id}
                className="rounded-2xl border border-border bg-background p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Tag size={19} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate font-heading text-lg font-bold text-foreground">
                        {campaign.campaign_name}
                      </h3>
                      <p className="mt-1 font-mono text-sm font-semibold text-primary">
                        {campaign.promo_code}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-foreground">
                    {campaignStatus(campaign)}
                  </span>
                </div>
                {campaign.description && (
                  <p className="mt-4 text-sm leading-6 text-muted">
                    {campaign.description}
                  </p>
                )}
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-muted">Discount</dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {formatDiscount(campaign, currency)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Redemptions</dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {campaign.redeemed_count}
                      {campaign.max_redemptions
                        ? ` / ${campaign.max_redemptions}`
                        : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Eligible listings</dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {campaign.listings.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Minimum subtotal</dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {new Intl.NumberFormat(undefined, {
                        style: "currency",
                        currency,
                        maximumFractionDigits: 2,
                      }).format(campaign.minimum_subtotal)}
                    </dd>
                  </div>
                </dl>
                <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => editCampaign(campaign)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant={campaign.is_enabled ? "ghost" : "secondary"}
                    onClick={() => void toggleCampaign(campaign)}
                  >
                    {campaign.is_enabled ? "Disable" : "Enable"}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-background p-8 text-center">
            <BadgePercent
              size={28}
              className="mx-auto text-primary"
              aria-hidden="true"
            />
            <p className="mt-3 font-semibold text-foreground">
              No campaigns yet
            </p>
            <p className="mt-1 text-sm text-muted">
              Create a promo code and choose which listings it applies to.
            </p>
          </div>
        )}
      </section>
      )}
    </div>
  );
}
