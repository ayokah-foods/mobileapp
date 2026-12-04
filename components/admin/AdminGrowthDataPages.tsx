"use client";

import { useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate, formatMoney } from "@/components/admin/AdminOrdersPage";
import {
  GrowthDeleteConfirmation,
  GrowthDetail,
  GrowthList,
  useGrowthListFilters,
} from "@/components/admin/AdminGrowthParts";
import { StatusPill } from "@/components/admin/StatusPill";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { type DataTableColumn } from "@/components/common/DataTable";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import {
  createAdminPromotionCampaign,
  deleteAdminPromotionCampaign,
  deleteAdminReview,
  fetchAdminGrowthShops,
  fetchAdminPromotionCampaigns,
  fetchAdminPromotionRedemptions,
  fetchAdminReviews,
  fetchAdminSellerListings,
  setAdminPromotionEnabled,
  updateAdminPromotionCampaign,
  type AdminPromotionCampaign,
  type AdminPromotionPayload,
  type AdminPromotionRedemption,
  type AdminReview,
} from "@/services/adminGrowth";

const CAMPAIGN_STATUSES = [
  "active",
  "scheduled",
  "ended",
  "enabled",
  "disabled",
];
const REDEMPTION_STATUSES = ["reserved", "redeemed", "released"];
const REVIEW_STATUSES = ["pending", "replied"];
const MAX_CAMPAIGN_LISTINGS = 100;

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  if (typeof detail === "string") return detail;
  return error instanceof Error && error.message ? error.message : fallback;
}

function campaignStatus(campaign: AdminPromotionCampaign) {
  const now = Date.now();
  if (!campaign.is_enabled) return "disabled";
  if (new Date(campaign.starts_at).getTime() > now) return "scheduled";
  if (new Date(campaign.ends_at).getTime() < now) return "ended";
  return "active";
}

function localDateTime(value?: string) {
  const date = value ? new Date(value) : new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

interface CampaignFormState {
  shop_id: string;
  campaign_name: string;
  promo_code: string;
  description: string;
  discount_type: "percentage" | "fixed";
  discount_value: string;
  minimum_subtotal: string;
  max_redemptions: string;
  starts_at: string;
  ends_at: string;
  is_enabled: boolean;
  listing_ids: number[];
}

function initialCampaignForm(
  campaign: AdminPromotionCampaign | null,
): CampaignFormState {
  return {
    shop_id: campaign ? String(campaign.shop_id) : "",
    campaign_name: campaign?.campaign_name ?? "",
    promo_code: campaign?.promo_code ?? "",
    description: campaign?.description ?? "",
    discount_type: campaign?.discount_type ?? "percentage",
    discount_value: campaign ? String(campaign.discount_value) : "",
    minimum_subtotal: campaign ? String(campaign.minimum_subtotal) : "0",
    max_redemptions:
      campaign?.max_redemptions == null ? "" : String(campaign.max_redemptions),
    starts_at: localDateTime(campaign?.starts_at),
    ends_at: localDateTime(
      campaign?.ends_at ?? new Date(Date.now() + 7 * 86_400_000).toISOString(),
    ),
    is_enabled: campaign?.is_enabled ?? true,
    listing_ids: campaign?.listings.map((listing) => listing.id) ?? [],
  };
}

function CampaignEditor({
  campaign,
  onCancel,
  onSubmit,
  saving,
}: {
  campaign: AdminPromotionCampaign | null;
  onCancel: () => void;
  onSubmit: (payload: AdminPromotionPayload) => void;
  saving: boolean;
}) {
  const [form, setForm] = useState(() => initialCampaignForm(campaign));
  const [shopSearch, setShopSearch] = useState(campaign?.shop_name ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const shopsQuery = useQuery({
    queryKey: ["admin-growth-promotion-shops", shopSearch],
    queryFn: () => fetchAdminGrowthShops(shopSearch),
  });
  const shops = shopsQuery.data?.items ?? [];
  const selectedShop = shops.find((shop) => String(shop.id) === form.shop_id);
  const ownerId = selectedShop?.owner_id ?? 0;
  const listingsQuery = useInfiniteQuery({
    queryKey: ["admin-growth-promotion-listings", ownerId],
    enabled: ownerId > 0,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchAdminSellerListings(ownerId, 100, pageParam),
    getNextPageParam: (lastPage) => {
      const next = lastPage.offset + lastPage.items.length;
      return next < lastPage.total ? next : undefined;
    },
  });
  const activeListings = useMemo(
    () =>
      (listingsQuery.data?.pages.flatMap((page) => page.items) ?? []).filter(
        (listing) => listing.status.toUpperCase() === "ACTIVE",
      ),
    [listingsQuery.data],
  );
  const listingTitles = useMemo(
    () =>
      new Map([
        ...(campaign?.listings.map(
          (listing) => [listing.id, listing.title] as const,
        ) ?? []),
        ...activeListings.map((listing) => [listing.id, listing.title] as const),
      ]),
    [activeListings, campaign],
  );

  function setField<K extends keyof CampaignFormState>(
    key: K,
    value: CampaignFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleListing(listingId: number, checked: boolean) {
    if (
      checked &&
      !form.listing_ids.includes(listingId) &&
      form.listing_ids.length >= MAX_CAMPAIGN_LISTINGS
    ) {
      setFormError(`A campaign can target up to ${MAX_CAMPAIGN_LISTINGS} listings.`);
      return;
    }
    setFormError(null);
    setField(
      "listing_ids",
      checked
        ? [...new Set([...form.listing_ids, listingId])]
        : form.listing_ids.filter((id) => id !== listingId),
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!form.shop_id) {
      setFormError("Select the seller shop for this campaign.");
      return;
    }
    if (!form.listing_ids.length) {
      setFormError("Select at least one active listing.");
      return;
    }
    if (
      form.discount_type === "percentage" &&
      (Number(form.discount_value) <= 0 || Number(form.discount_value) > 100)
    ) {
      setFormError("Percentage discounts must be greater than 0 and no more than 100.");
      return;
    }
    if (!Number.isFinite(Number(form.discount_value)) || Number(form.discount_value) <= 0) {
      setFormError("Enter a discount value greater than zero.");
      return;
    }
    if (!Number.isFinite(Number(form.minimum_subtotal)) || Number(form.minimum_subtotal) < 0) {
      setFormError("Enter a valid minimum subtotal.");
      return;
    }
    if (
      form.max_redemptions &&
      (!Number.isInteger(Number(form.max_redemptions)) ||
        Number(form.max_redemptions) < 1)
    ) {
      setFormError("Maximum redemptions must be a positive whole number.");
      return;
    }
    const startsAt = new Date(form.starts_at);
    const endsAt = new Date(form.ends_at);
    if (
      Number.isNaN(startsAt.getTime()) ||
      Number.isNaN(endsAt.getTime()) ||
      startsAt >= endsAt
    ) {
      setFormError("Choose valid dates and ensure the end date is after the start date.");
      return;
    }

    onSubmit({
      shop_id: Number(form.shop_id),
      campaign_name: form.campaign_name.trim(),
      campaign_type: "promo_code",
      promo_code: form.promo_code.trim().toUpperCase(),
      description: form.description.trim() || null,
      discount_type: form.discount_type,
      discount_value: Number(form.discount_value),
      minimum_subtotal: Number(form.minimum_subtotal),
      max_redemptions: form.max_redemptions ? Number(form.max_redemptions) : null,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      is_enabled: form.is_enabled,
      listing_ids: form.listing_ids,
    });
  }

  return (
    <section className="rounded-2xl border border-border bg-background p-5 shadow-sm sm:p-7">
      <header className="mb-5">
        <h3 className="font-heading text-xl font-bold">
          {campaign ? "Edit promotion campaign" : "Create promotion campaign"}
        </h3>
        <p className="mt-1 text-sm text-muted">
          Discounts apply to selected listing subtotals; delivery fees are excluded.
        </p>
      </header>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <TextInput
              label="Find seller shop"
              value={shopSearch}
              onChange={(event) => setShopSearch(event.target.value)}
              placeholder="Search shops or seller email"
              disabled={Boolean(campaign)}
            />
            <SelectDropdown
              label="Seller shop"
              value={form.shop_id}
              disabled={Boolean(campaign) || shopsQuery.isLoading}
              onChange={(event) => {
                setField("shop_id", event.target.value);
                setField("listing_ids", []);
              }}
              options={[
                { label: "Select a shop", value: "" },
                ...shops.map((shop) => ({
                  label: `${shop.name} · ${shop.owner_email}`,
                  value: String(shop.id),
                })),
              ]}
            />
            {shopsQuery.error ? (
              <p role="alert" className="text-xs text-tertiary">
                Could not load seller shops. {errorText(shopsQuery.error, "")}
              </p>
            ) : null}
          </div>
          <TextInput
            label="Campaign name"
            value={form.campaign_name}
            onChange={(event) => setField("campaign_name", event.target.value)}
            maxLength={120}
            required
            placeholder="Holiday campaign"
          />
          <TextInput
            label="Promo code"
            value={form.promo_code}
            onChange={(event) =>
              setField("promo_code", event.target.value.toUpperCase())
            }
            minLength={3}
            maxLength={40}
            pattern="[A-Za-z0-9_-]{3,40}"
            required
            placeholder="HOLIDAY10"
            helperText="Letters, numbers, hyphens, and underscores."
          />
          <SelectDropdown
            label="Discount type"
            value={form.discount_type}
            onChange={(event) =>
              setField(
                "discount_type",
                event.target.value === "fixed" ? "fixed" : "percentage",
              )
            }
            options={[
              { label: "Percentage", value: "percentage" },
              { label: "Fixed amount", value: "fixed" },
            ]}
          />
          <TextInput
            label={`Discount value${form.discount_type === "percentage" ? " (%)" : ""}`}
            type="number"
            min="0.01"
            max={form.discount_type === "percentage" ? "100" : undefined}
            step="0.01"
            value={form.discount_value}
            onChange={(event) => setField("discount_value", event.target.value)}
            required
          />
          <TextInput
            label="Minimum eligible subtotal"
            type="number"
            min="0"
            step="0.01"
            value={form.minimum_subtotal}
            onChange={(event) =>
              setField("minimum_subtotal", event.target.value)
            }
            required
          />
          <TextInput
            label="Maximum redemptions"
            type="number"
            min="1"
            step="1"
            value={form.max_redemptions}
            onChange={(event) =>
              setField("max_redemptions", event.target.value)
            }
            helperText="Leave blank for no campaign-wide limit."
          />
          <TextInput
            label="Starts at"
            type="datetime-local"
            value={form.starts_at}
            onChange={(event) => setField("starts_at", event.target.value)}
            required
          />
          <TextInput
            label="Ends at"
            type="datetime-local"
            value={form.ends_at}
            onChange={(event) => setField("ends_at", event.target.value)}
            required
          />
        </div>
        <TextArea
          label="Description (optional)"
          value={form.description}
          onChange={(event) => setField("description", event.target.value)}
          rows={3}
          maxLength={500}
        />
        <Checkbox
          label="Campaign is enabled"
          checked={form.is_enabled}
          onChange={(event) => setField("is_enabled", event.target.checked)}
        />

        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold">Eligible active listings</legend>
          <p className="text-xs text-muted">
            Select up to {MAX_CAMPAIGN_LISTINGS}. Existing selections remain listed when editing.
          </p>
          {form.listing_ids.length ? (
            <ul className="flex flex-wrap gap-2">
              {form.listing_ids.map((id) => (
                <li
                  key={id}
                  className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs"
                >
                  {listingTitles.get(id) ?? `Listing #${id}`}
                  <button
                    type="button"
                    className="font-bold text-tertiary"
                    aria-label={`Remove ${listingTitles.get(id) ?? `listing ${id}`}`}
                    onClick={() => toggleListing(id, false)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {ownerId === 0 ? (
            <p className="text-sm text-muted">Choose a shop to load its listings.</p>
          ) : listingsQuery.isLoading ? (
            <p className="text-sm text-muted">Loading listings…</p>
          ) : activeListings.length ? (
            <>
              <div className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-2">
                {activeListings.map((listing) => (
                  <Checkbox
                    key={listing.id}
                    label={listing.title}
                    checked={form.listing_ids.includes(listing.id)}
                    disabled={
                      !form.listing_ids.includes(listing.id) &&
                      form.listing_ids.length >= MAX_CAMPAIGN_LISTINGS
                    }
                    onChange={(event) =>
                      toggleListing(listing.id, event.target.checked)
                    }
                  />
                ))}
              </div>
              {listingsQuery.hasNextPage ? (
                <Button
                  type="button"
                  variant="outline"
                  loading={listingsQuery.isFetchingNextPage}
                  onClick={() => void listingsQuery.fetchNextPage()}
                >
                  Load more listings
                </Button>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-muted">This shop has no active listings.</p>
          )}
        </fieldset>
        {formError ? (
          <p role="alert" className="text-sm font-medium text-tertiary">
            {formError}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {campaign ? "Save campaign" : "Create campaign"}
          </Button>
        </div>
      </form>
    </section>
  );
}

export function AdminPromotionsPage() {
  const filters = useGrowthListFilters();
  const queryClient = useQueryClient();
  const [editor, setEditor] = useState<
    AdminPromotionCampaign | null | undefined
  >(undefined);
  const [deleteTarget, setDeleteTarget] =
    useState<AdminPromotionCampaign | null>(null);
  const query = useQuery({
    queryKey: [
      "admin-growth-promotions",
      filters.page,
      filters.pageSize,
      filters.search,
      filters.status,
    ],
    queryFn: () =>
      fetchAdminPromotionCampaigns({
        limit: filters.pageSize,
        offset: (filters.page - 1) * filters.pageSize,
        search: filters.search,
        status: filters.status,
      }),
    placeholderData: (previous) => previous,
  });
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["admin-growth-promotions"] });
  const save = useMutation({
    mutationFn: ({ id, payload }: { id: number | null; payload: AdminPromotionPayload }) =>
      id
        ? updateAdminPromotionCampaign(id, payload)
        : createAdminPromotionCampaign(payload),
    onSuccess: async (_campaign, variables) => {
      toast.success(variables.id ? "Promotion campaign updated." : "Promotion campaign created.");
      setEditor(undefined);
      await refresh();
    },
    onError: (error) =>
      toast.error(errorText(error, "Could not save this promotion campaign.")),
  });
  const toggle = useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) =>
      setAdminPromotionEnabled(id, enabled),
    onSuccess: async (campaign) => {
      toast.success(campaign.is_enabled ? "Campaign enabled." : "Campaign disabled.");
      await refresh();
    },
    onError: (error) =>
      toast.error(errorText(error, "Could not update campaign status.")),
  });
  const remove = useMutation({
    mutationFn: deleteAdminPromotionCampaign,
    onSuccess: async () => {
      toast.success("Campaign deleted.");
      setDeleteTarget(null);
      await refresh();
    },
    onError: (error) =>
      toast.error(errorText(error, "Could not delete the campaign.")),
  });
  const campaigns = query.data?.items ?? [];
  const columns: DataTableColumn<AdminPromotionCampaign>[] = [
    {
      key: "campaign",
      header: "Campaign",
      primary: true,
      cell: (campaign) => (
        <div>
          <p className="font-semibold">{campaign.campaign_name}</p>
          <p className="text-xs text-muted">{campaign.promo_code}</p>
        </div>
      ),
    },
    {
      key: "shop",
      header: "Shop / seller",
      cell: (campaign) => (
        <div>
          <p>{campaign.shop_name}</p>
          <p className="text-xs text-muted">{campaign.owner_email}</p>
        </div>
      ),
    },
    {
      key: "discount",
      header: "Discount",
      cell: (campaign) =>
        campaign.discount_type === "percentage"
          ? `${campaign.discount_value}%`
          : formatMoney(campaign.discount_value, campaign.currency),
    },
    {
      key: "redemptions",
      header: "Redemptions",
      cell: (campaign) =>
        `${campaign.redeemed_count} redeemed${
          campaign.max_redemptions ? ` / ${campaign.max_redemptions}` : ""
        }`,
    },
    {
      key: "dates",
      header: "Schedule",
      cell: (campaign) => (
        <span className="text-xs">
          {formatDate(campaign.starts_at)} – {formatDate(campaign.ends_at)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (campaign) => <StatusPill status={campaignStatus(campaign)} />,
    },
    {
      key: "actions",
      header: "Actions",
      cell: (campaign) => (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-9 px-3 text-xs"
            onClick={() => setEditor(campaign)}
          >
            <Pencil className="size-3.5" aria-hidden="true" /> Edit
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-9 px-3 text-xs"
            loading={toggle.isPending}
            onClick={() =>
              toggle.mutate({ id: campaign.id, enabled: !campaign.is_enabled })
            }
          >
            {campaign.is_enabled ? "Disable" : "Enable"}
          </Button>
          {campaign.redemption_record_count === 0 ? (
            <Button
              type="button"
              variant="tertiary"
              className="min-h-9 px-3 text-xs"
              onClick={() => setDeleteTarget(campaign)}
            >
              <Trash2 className="size-3.5" aria-hidden="true" /> Delete
            </Button>
          ) : (
            <span className="self-center text-xs text-muted">History retained</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <GrowthList
        title="Promotions"
        description="Manage seller promo campaigns across the marketplace. Campaigns with redemption history are retained and can be disabled."
        searchLabel="Search promotions"
        searchPlaceholder="Search campaign, code, shop or seller"
        statusLabel="Campaign status"
        statuses={CAMPAIGN_STATUSES}
        filters={filters}
        rows={campaigns}
        columns={columns}
        getRowKey={(campaign) => campaign.id}
        total={query.data?.total ?? 0}
        isLoading={query.isFetching}
        isError={Boolean(query.error)}
        onRetry={() => void query.refetch()}
        emptyMessage="No promotion campaigns found."
        toolbarExtra={
          <Button
            type="button"
            onClick={() => setEditor(null)}
            className="min-h-11 px-4 text-sm"
          >
            <Plus className="size-4" aria-hidden="true" /> New campaign
          </Button>
        }
      >
        {editor !== undefined ? (
          <CampaignEditor
            key={editor?.id ?? "new"}
            campaign={editor}
            saving={save.isPending}
            onCancel={() => setEditor(undefined)}
            onSubmit={(payload) =>
              save.mutate({ id: editor?.id ?? null, payload })
            }
          />
        ) : null}
      </GrowthList>
      {deleteTarget ? (
        <GrowthDeleteConfirmation
          title="Delete promotion campaign?"
          message={`Delete “${deleteTarget.campaign_name}” permanently? Campaigns with redemption history cannot be deleted.`}
          loading={remove.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => remove.mutate(deleteTarget.id)}
        />
      ) : null}
    </>
  );
}

export function AdminPromotionRedemptionsPage() {
  const filters = useGrowthListFilters();
  const query = useQuery({
    queryKey: [
      "admin-growth-redemptions",
      filters.page,
      filters.pageSize,
      filters.search,
      filters.status,
    ],
    queryFn: () =>
      fetchAdminPromotionRedemptions({
        limit: filters.pageSize,
        offset: (filters.page - 1) * filters.pageSize,
        search: filters.search,
        status: filters.status,
      }),
    placeholderData: (previous) => previous,
  });
  const columns: DataTableColumn<AdminPromotionRedemption>[] = [
    {
      key: "promotion",
      header: "Promotion",
      primary: true,
      cell: (row) => (
        <div>
          <p className="font-semibold">{row.campaign_name}</p>
          <p className="text-xs text-muted">{row.promo_code}</p>
        </div>
      ),
    },
    { key: "shop", header: "Shop", cell: (row) => row.shop_name },
    { key: "customer", header: "Customer", cell: (row) => row.customer_email },
    {
      key: "discount",
      header: "Discount",
      cell: (row) => formatMoney(row.discount_amount, row.currency),
    },
    {
      key: "order",
      header: "Order",
      cell: (row) => row.order_reference ?? (row.order_id ? `#${row.order_id}` : "—"),
    },
    {
      key: "reserved",
      header: "Reserved",
      cell: (row) => formatDate(row.reserved_at),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusPill status={row.status} />,
    },
  ];
  return (
    <GrowthList
      title="Promotion redemptions"
      description="Read-only redemption and reservation history across seller campaigns."
      searchLabel="Search redemptions"
      searchPlaceholder="Search code, campaign, customer or shop"
      statusLabel="Redemption status"
      statuses={REDEMPTION_STATUSES}
      filters={filters}
      rows={query.data?.items ?? []}
      columns={columns}
      getRowKey={(row) => row.id}
      total={query.data?.total ?? 0}
      isLoading={query.isFetching}
      isError={Boolean(query.error)}
      onRetry={() => void query.refetch()}
      emptyMessage="No promotion redemptions found."
    />
  );
}

export function AdminReviewsPage() {
  const filters = useGrowthListFilters();
  const [rating, setRating] = useState<number | undefined>();
  const [selected, setSelected] = useState<AdminReview | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminReview | null>(null);
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: [
      "admin-growth-reviews",
      filters.page,
      filters.pageSize,
      filters.search,
      filters.status,
      rating,
    ],
    queryFn: () =>
      fetchAdminReviews({
        limit: filters.pageSize,
        offset: (filters.page - 1) * filters.pageSize,
        search: filters.search,
        status: filters.status,
        rating,
      }),
    placeholderData: (previous) => previous,
  });
  const remove = useMutation({
    mutationFn: deleteAdminReview,
    onSuccess: async () => {
      toast.success("Review removed and shop rating refreshed.");
      setDeleteTarget(null);
      setSelected(null);
      await queryClient.invalidateQueries({ queryKey: ["admin-growth-reviews"] });
    },
    onError: (error) => toast.error(errorText(error, "Could not remove review.")),
  });
  const columns: DataTableColumn<AdminReview>[] = [
    {
      key: "review",
      header: "Review",
      primary: true,
      cell: (row) => (
        <div>
          <p className="font-semibold">{row.listing_title}</p>
          <p className="text-xs text-muted">{row.shop_name}</p>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      cell: (row) => (
        <div>
          <p>{row.customer_name}</p>
          <p className="text-xs text-muted">{row.customer_email}</p>
        </div>
      ),
    },
    {
      key: "rating",
      header: "Rating",
      cell: (row) => (
        <span aria-label={`${row.rating} out of 5 stars`}>
          {"★".repeat(row.rating)}
          {"☆".repeat(5 - row.rating)}
        </span>
      ),
    },
    {
      key: "comment",
      header: "Comment",
      cell: (row) => (
        <span className="block max-w-sm truncate">{row.comment ?? "No comment"}</span>
      ),
    },
    { key: "created", header: "Created", cell: (row) => formatDate(row.created_at) },
    {
      key: "actions",
      header: "Action",
      cell: (row) => (
        <Button
          type="button"
          variant="tertiary"
          className="min-h-9 px-3 text-xs"
          onClick={() => setDeleteTarget(row)}
        >
          <Trash2 className="size-3.5" aria-hidden="true" /> Remove
        </Button>
      ),
    },
  ];

  return (
    <>
      <GrowthList
        title="Reviews"
        description="Review customer feedback and remove content that violates marketplace policy. Removal recalculates the shop rating."
        searchLabel="Search reviews"
        searchPlaceholder="Search review, customer, listing or shop"
        statusLabel="Seller reply status"
        statuses={REVIEW_STATUSES}
        filters={filters}
        rows={query.data?.items ?? []}
        columns={columns}
        getRowKey={(row) => row.id}
        onRowClick={setSelected}
        total={query.data?.total ?? 0}
        isLoading={query.isFetching}
        isError={Boolean(query.error)}
        onRetry={() => void query.refetch()}
        emptyMessage="No reviews found."
        toolbarExtra={
          <SelectDropdown
            aria-label="Review rating"
            value={rating ? String(rating) : ""}
            onChange={(event) => {
              setRating(event.target.value ? Number(event.target.value) : undefined);
              filters.setPage(1);
            }}
            options={[
              { label: "All ratings", value: "" },
              ...[5, 4, 3, 2, 1].map((value) => ({
                label: `${value} stars`,
                value: String(value),
              })),
            ]}
          />
        }
      >
        {selected ? (
          <GrowthDetail title={`Review · ${selected.listing_title}`}>
            <div className="space-y-4">
              <p className="text-sm">{selected.comment || "No written comment."}</p>
              {selected.reply ? (
                <div className="rounded-xl bg-surface p-3">
                  <p className="text-xs font-semibold text-muted">Seller reply</p>
                  <p className="mt-1 text-sm">{selected.reply}</p>
                </div>
              ) : null}
              <p className="text-xs text-muted">
                {selected.customer_name} · {selected.customer_email} · {formatDate(selected.created_at)}
              </p>
              {selected.images.length ? (
                <ul className="flex flex-wrap gap-3">
                  {selected.images.map((image) => (
                    <li key={image}>
                      <a
                        href={image}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-semibold text-primary underline"
                      >
                        View customer image
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
              <Button
                type="button"
                variant="tertiary"
                onClick={() => setDeleteTarget(selected)}
              >
                <Trash2 className="size-4" aria-hidden="true" /> Remove review
              </Button>
            </div>
          </GrowthDetail>
        ) : null}
      </GrowthList>
      {deleteTarget ? (
        <GrowthDeleteConfirmation
          title="Remove customer review?"
          message={`This permanently removes the ${deleteTarget.rating}-star review from ${deleteTarget.customer_name}. The shop's cached review count and average rating will be recalculated.`}
          loading={remove.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => remove.mutate(deleteTarget.id)}
        />
      ) : null}
    </>
  );
}
