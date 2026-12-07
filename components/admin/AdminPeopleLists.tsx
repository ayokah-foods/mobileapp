"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate, formatMoney } from "@/components/admin/AdminOrdersPage";
import { AdminItemsOverview } from "@/components/admin/AdminItemsOverview";
import { SellerFilterChip } from "@/components/admin/AdminPeopleParts";
import { StatusPill, humanise } from "@/components/admin/StatusPill";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import {
  GooglePlaceAutocomplete,
  type GooglePlaceAddress,
} from "@/components/common/GooglePlaceAutocomplete";
import { PhoneInputGroup } from "@/components/common/PhoneInputGroup";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import {
  fetchList,
  type CustomerRow,
  type ItemRow,
  type KycRow,
  type ListEndpoint,
  type PayoutAccountRow,
  type PayoutRequestRow,
  type ReturnRow,
  type SellerProfileRow,
  type ShipmentListRow,
  type ShopRow,
  type ZoneRow,
  type ZoneRate,
  type ZoneUpdatePayload,
  setDeliveryZoneStatus,
  updateDeliveryZone,
} from "@/services/adminPeople";
import { setAdminServiceStatus } from "@/services/adminCatalog";

const PAGE_SIZES = [10, 25, 50];

interface FilterOption {
  label: string;
  value: string;
}

interface ListConfig<T> {
  endpoint: ListEndpoint;
  title: string;
  description: string;
  filterLabel: string;
  filters: FilterOption[];
  channelFilter?: boolean;
  columns: DataTableColumn<T>[];
  href: (row: T) => string;
  getKey: (row: T) => number;
  overview?: (sellerId?: number) => ReactNode;
  sellerFilter?: boolean;
}

const person = (name: string, email: string) => (
  <div className="min-w-0">
    <p className="truncate font-medium">{name}</p>
    <p className="truncate text-xs text-muted">{email}</p>
  </div>
);

async function fetchSellerFilterOptions(): Promise<FilterOption[]> {
  const pageSize = 100;
  const shops: ShopRow[] = [];
  let offset = 0;
  let total = 0;

  while (true) {
    const page = await fetchList<ShopRow>("shops", {
      limit: pageSize,
      offset,
    });
    if (page.items.length === 0) break;
    shops.push(...page.items);
    total = page.total;
    offset += page.items.length;
    if (offset >= total) break;
  }

  const sellers = new Map<number, FilterOption>();
  for (const shop of shops) {
    if (!sellers.has(shop.owner_id)) {
      sellers.set(shop.owner_id, {
        label: shop.name,
        value: String(shop.owner_id),
      });
    }
  }
  return [...sellers.values()].sort((left, right) =>
    left.label.localeCompare(right.label),
  );
}

const yesNo = (value: boolean) => (
  <StatusPill status={value ? "verified" : "pending"} />
);

const customerConfig: ListConfig<CustomerRow> = {
  endpoint: "customers",
  title: "Customers",
  description: "Everyone who buys on the marketplace.",
  filterLabel: "Account status",
  filters: [
    { label: "All accounts", value: "" },
    { label: "Active", value: "true" },
    { label: "Inactive", value: "false" },
  ],
  href: (row) => `/admin/people/customers/${row.id}`,
  getKey: (row) => row.id,
  columns: [
    {
      key: "customer",
      header: "Customer",
      primary: true,
      cell: (row) => person(row.name, row.email),
    },
    { key: "phone", header: "Phone", cell: (row) => row.phone ?? "—" },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <StatusPill status={row.is_active ? "active" : "inactive"} />
      ),
    },
    { key: "email", header: "Email", cell: (row) => yesNo(row.email_verified) },
    { key: "orders", header: "Orders", cell: (row) => row.orders_count },
    { key: "joined", header: "Joined", cell: (row) => formatDate(row.created_at) },
  ],
};

const shopConfig: ListConfig<ShopRow> = {
  endpoint: "shops",
  title: "Sellers & shops",
  description: "Every shop and the seller who runs it. Open one for the full seller view.",
  filterLabel: "Shop status",
  filters: [
    { label: "All shops", value: "" },
    { label: "Active", value: "active" },
    { label: "Inactive", value: "inactive" },
    { label: "Vacation", value: "vacation" },
    { label: "Suspended", value: "suspended" },
  ],
  href: (row) => `/admin/people/sellers/${row.owner_id}`,
  getKey: (row) => row.id,
  columns: [
    {
      key: "shop",
      header: "Shop",
      primary: true,
      cell: (row) => person(row.name, `/${row.slug}`),
    },
    { key: "owner", header: "Seller", cell: (row) => person(row.owner_name, row.owner_email) },
    { key: "status", header: "Status", cell: (row) => <StatusPill status={row.status} /> },
    { key: "verified", header: "Verified", cell: (row) => yesNo(row.is_verified) },
    {
      key: "fulfilment",
      header: "Self-fulfilment",
      cell: (row) => row.self_fulfillment_enabled ? (
          <StatusPill status="offered" tone="good" />
        ) : (
          <StatusPill status="not offered" tone="neutral" />
        ),
    },
    { key: "listings", header: "Listings", cell: (row) => row.listings_count },
    { key: "sales", header: "Sales", cell: (row) => row.total_sales_count },
    {
      key: "location",
      header: "Location",
      hideOnMobile: true,
      cell: (row) => [row.city, row.country].filter(Boolean).join(", ") || "—",
    },
  ],
};

const profileConfig: ListConfig<SellerProfileRow> = {
  endpoint: "seller-profiles",
  title: "Seller profiles",
  description: "Business details sellers submitted when they signed up.",
  filterLabel: "Verification",
  filters: [
    { label: "All profiles", value: "" },
    { label: "Unsubmitted", value: "unsubmitted" },
    { label: "Pending", value: "pending" },
    { label: "Approved", value: "approved" },
    { label: "Rejected", value: "rejected" },
  ],
  href: (row) => `/admin/people/sellers/${row.owner_id}`,
  getKey: (row) => row.id,
  columns: [
    {
      key: "seller",
      header: "Seller",
      primary: true,
      cell: (row) => person(row.owner_name, row.owner_email),
    },
    { key: "business", header: "Business", cell: (row) => row.business_name ?? row.shop_name ?? "—" },
    { key: "type", header: "Type", cell: (row) => <span className="capitalize">{row.entity_type}</span> },
    { key: "status", header: "Verification", cell: (row) => <StatusPill status={row.verification_status} /> },
    { key: "accounts", header: "Payout accounts", cell: (row) => row.payout_accounts_count },
    { key: "submitted", header: "Submitted", cell: (row) => formatDate(row.submitted_at) },
  ],
};

const kycConfig: ListConfig<KycRow> = {
  endpoint: "kyc",
  title: "Identity / KYC",
  description: "Identity checks and the documents on file. Document files are not shown here.",
  filterLabel: "KYC status",
  filters: profileConfig.filters.map((f) =>
    f.label === "All profiles" ? { ...f, label: "All statuses" } : f,
  ),
  href: (row) => `/admin/people/sellers/${row.owner_id}`,
  getKey: (row) => row.id,
  columns: [
    {
      key: "seller",
      header: "Seller",
      primary: true,
      cell: (row) => person(row.owner_name, row.owner_email),
    },
    { key: "status", header: "Status", cell: (row) => <StatusPill status={row.verification_status} /> },
    {
      key: "identity",
      header: "Identity",
      cell: (row) => (
        <div>
          <p className="capitalize">{row.identity_type?.replaceAll("_", " ") ?? "—"}</p>
          <p className="text-xs text-muted">
            {row.identity_verified ? "Verified" : "Not verified"}
          </p>
        </div>
      ),
    },
    {
      key: "docs",
      header: "Documents",
      cell: (row) =>
        [row.has_identity_document && "ID", row.has_business_document && "Business"]
          .filter(Boolean)
          .join(" · ") || "None",
    },
    { key: "reason", header: "Rejection reason", hideOnMobile: true, cell: (row) => row.rejection_reason ?? "—" },
    { key: "submitted", header: "Submitted", cell: (row) => formatDate(row.submitted_at) },
  ],
};

export const payoutAccountColumns: DataTableColumn<PayoutAccountRow>[] = [
  {
    key: "account",
    header: "Account",
    primary: true,
    cell: (row) => (
      <div>
        <p className="font-medium">{row.account_name}</p>
        <p className="text-xs text-muted">
          {row.bank_name} · {row.account_hint}
        </p>
      </div>
    ),
  },
  { key: "method", header: "Method", cell: (row) => <span className="capitalize">{row.payout_method.replaceAll("_", " ")}</span> },
  { key: "currency", header: "Currency", cell: (row) => row.currency },
  { key: "primary", header: "Primary", cell: (row) => (row.is_primary ? "Yes" : "No") },
  { key: "verified", header: "Verified", cell: (row) => yesNo(row.is_verified) },
];

const payoutConfig: ListConfig<PayoutAccountRow> = {
  endpoint: "payout-accounts",
  title: "Payout accounts",
  description: "Where sellers are paid. Account numbers are masked.",
  filterLabel: "Verification",
  filters: [
    { label: "All accounts", value: "" },
    { label: "Verified", value: "true" },
    { label: "Not verified", value: "false" },
  ],
  href: (row) => `/admin/people/sellers/${row.owner_id}`,
  getKey: (row) => row.id,
  columns: [
    {
      key: "seller",
      header: "Seller",
      cell: (row) => person(row.owner_name, row.owner_email),
    },
    ...payoutAccountColumns,
  ],
};

export const payoutRequestColumns: DataTableColumn<PayoutRequestRow>[] = [
  {
    key: "ref",
    header: "Request",
    primary: true,
    cell: (p) => (
      <div>
        <p className="font-medium">{p.reference}</p>
        <p className="text-xs text-muted">{formatDate(p.created_at)}</p>
      </div>
    ),
  },
  {
    key: "seller",
    header: "Seller",
    cell: (p) => person(p.owner_name ?? "—", p.owner_email ?? p.shop_name ?? ""),
  },
  { key: "net", header: "Net payout", cell: (p) => <b>{formatMoney(p.net_amount, "GBP")}</b> },
  { key: "gross", header: "Gross", cell: (p) => formatMoney(p.gross_amount, "GBP") },
  { key: "fee", header: "Commission", cell: (p) => formatMoney(p.commission_amount, "GBP") },
  { key: "status", header: "Status", cell: (p) => <StatusPill status={p.status} /> },
  { key: "processed", header: "Processed", cell: (p) => formatDate(p.processed_at) },
];

const payoutRequestConfig: ListConfig<PayoutRequestRow> = {
  endpoint: "payout-requests",
  title: "Payout requests",
  description: "Withdrawals sellers have asked for.",
  filterLabel: "Request status",
  filters: [
    { label: "All requests", value: "" },
    { label: "Pending", value: "pending" },
    { label: "Paid", value: "paid" },
    { label: "Rejected", value: "rejected" },
  ],
  href: (row) => `/admin/people/sellers/${row.owner_id}`,
  getKey: (row) => row.id,
  columns: payoutRequestColumns,
};

const STOCK_REASONS = new Set(["Low stock", "Out of stock"]);
const ITEM_CHANNEL_FILTERS: FilterOption[] = [
  { label: "All channels", value: "" },
  { label: "Facebook & Instagram", value: "meta" },
  { label: "Pinterest", value: "pinterest" },
];

const itemConfig: ListConfig<ItemRow> = {
  endpoint: "items",
  title: "Items",
  description: "Every listing on the marketplace.",
  filterLabel: "Item status",
  filters: [
    { label: "All items", value: "" },
    { label: "Active", value: "ACTIVE" },
    { label: "Needs attention", value: "ATTENTION" },
    { label: "Draft", value: "DRAFT" },
    { label: "Inactive", value: "INACTIVE" },
    { label: "Archived", value: "ARCHIVED" },
  ],
  channelFilter: true,
  href: (row) => `/admin/items/${row.id}`,
  getKey: (row) => row.id,
  overview: (sellerId) => <AdminItemsOverview sellerId={sellerId} />,
  columns: [
    {
      key: "title",
      header: "Item",
      primary: true,
      cell: (l) => (
        <div className="min-w-0">
          {person(l.title, l.shop_name)}
          {l.attention.some((reason) => !STOCK_REASONS.has(reason)) ? (
            <div className="mt-1 flex flex-wrap gap-1">
              {l.attention
                .filter((reason) => !STOCK_REASONS.has(reason))
                .map((reason) => (
                <StatusPill key={reason} status={reason} tone="bad" />
              ))}
            </div>
          ) : null}
        </div>
      ),
    },
    { key: "seller", header: "Seller", cell: (l) => l.owner_name },
    { key: "status", header: "Status", cell: (l) => <StatusPill status={l.status} /> },
    {
      key: "price",
      header: "Price",
      cell: (l) => formatMoney(l.sales_price ?? l.regular_price, "GBP"),
    },
    {
      key: "stock",
      header: "Stock",
      cell: (l) => {
        const reason = l.attention.find((r) => STOCK_REASONS.has(r));
        return (
          <div className="flex flex-wrap items-center gap-2">
            <span>{l.stock_quantity}</span>
            {reason ? <StatusPill status={reason} tone="bad" /> : null}
          </div>
        );
      },
    },
    {
      key: "meta",
      header: "Facebook & Instagram",
      cell: (l) => <StatusPill status={l.meta_status} />,
    },
    {
      key: "pinterest",
      header: "Pinterest",
      cell: (l) => <StatusPill status={l.pinterest_status} />,
    },
    { key: "added", header: "Added", cell: (l) => formatDate(l.created_at) },
  ],
};

function ServiceStatusToggle({ item }: { item: ItemRow }) {
  const queryClient = useQueryClient();
  const isActive = item.status === "ACTIVE";
  const canToggle = isActive || item.status === "INACTIVE";
  const update = useMutation({
    mutationFn: () =>
      setAdminServiceStatus(item.id, isActive ? "INACTIVE" : "ACTIVE"),
    onSuccess: async () => {
      toast.success(isActive ? "Service deactivated." : "Service activated.");
      await queryClient.invalidateQueries({ queryKey: ["admin-people", "services"] });
    },
    onError: (error) => {
      const detail = axios.isAxiosError(error)
        ? error.response?.data?.detail
        : null;
      toast.error(
        typeof detail === "string" ? detail : "Could not change service status.",
      );
    },
  });

  if (!canToggle) return <span className="text-muted">—</span>;
  return (
    <Button
      variant={isActive ? "outline" : "primary"}
      className="min-h-10 px-3 text-sm"
      loading={update.isPending}
      onClick={(event) => {
        event.stopPropagation();
        update.mutate();
      }}
    >
      {isActive ? "Set inactive" : "Set active"}
    </Button>
  );
}

const serviceConfig: ListConfig<ItemRow> = {
  endpoint: "services",
  title: "Services",
  description: "Review seller services and switch their visibility on or off.",
  filterLabel: "Service status",
  filters: [
    { label: "All services", value: "" },
    { label: "Active", value: "ACTIVE" },
    { label: "Needs attention", value: "ATTENTION" },
    { label: "Inactive", value: "INACTIVE" },
    { label: "Draft", value: "DRAFT" },
    { label: "Archived", value: "ARCHIVED" },
  ],
  channelFilter: true,
  href: (row) => `/admin/items/${row.id}`,
  getKey: (row) => row.id,
  columns: [
    {
      key: "title",
      header: "Service",
      primary: true,
      cell: (row) => person(row.title, row.shop_name),
    },
    { key: "seller", header: "Seller", cell: (row) => row.owner_name },
    { key: "status", header: "Status", cell: (row) => <StatusPill status={row.status} /> },
    {
      key: "price",
      header: "Price",
      cell: (row) => formatMoney(row.sales_price ?? row.regular_price, "GBP"),
    },
    {
      key: "meta",
      header: "Facebook & Instagram",
      cell: (row) => <StatusPill status={row.meta_status} />,
    },
    {
      key: "pinterest",
      header: "Pinterest",
      cell: (row) => <StatusPill status={row.pinterest_status} />,
    },
    { key: "added", header: "Added", cell: (row) => formatDate(row.created_at) },
    {
      key: "actions",
      header: "Visibility",
      cell: (row) => <ServiceStatusToggle item={row} />,
    },
  ],
};

const shipmentConfig: ListConfig<ShipmentListRow> = {
  endpoint: "shipments",
  title: "Shipments",
  description: "Shipments sellers have booked through the platform.",
  filterLabel: "Shipment status",
  filters: [
    { label: "All shipments", value: "" },
    { label: "Booking", value: "booking" },
    { label: "Booked", value: "booked" },
    { label: "Failed", value: "booking_failed" },
    { label: "Refunded", value: "refunded" },
  ],
  href: (row) => `/admin/shipments/${row.id}`,
  getKey: (row) => row.id,
  columns: [
    {
      key: "ref",
      header: "Shipment",
      primary: true,
      cell: (s) => person(s.reference, formatDate(s.created_at)),
    },
    { key: "seller", header: "Seller", cell: (s) => person(s.owner_name, s.shop_name ?? "") },
    { key: "carrier", header: "Carrier", cell: (s) => <span className="capitalize">{s.provider}</span> },
    { key: "tracking", header: "Tracking", cell: (s) => s.tracking_number ?? "—" },
    { key: "cost", header: "Cost", cell: (s) => formatMoney(s.total_gbp, "GBP") },
    { key: "status", header: "Status", cell: (s) => <StatusPill status={s.status} /> },
  ],
};

function PeopleListPage<T>({
  config,
  sellerId,
  clearHref,
}: {
  config: ListConfig<T>;
  sellerId?: number;
  clearHref?: string;
}) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [sellerSelection, setSellerSelection] = useState<{
    routeSellerId: number | undefined;
    value: string;
  }>(() => ({
    routeSellerId: sellerId,
    value: sellerId ? String(sellerId) : "",
  }));
  const selectedSellerId =
    sellerSelection.routeSellerId === sellerId
      ? sellerSelection.value
      : sellerId
        ? String(sellerId)
        : "";
  const effectiveSellerId = config.sellerFilter
    ? selectedSellerId
      ? Number(selectedSellerId)
      : undefined
    : sellerId;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const sellerOptionsQuery = useQuery({
    queryKey: ["admin-people", "delivery-zone-seller-options"],
    queryFn: fetchSellerFilterOptions,
    enabled: config.sellerFilter === true,
    staleTime: 5 * 60 * 1000,
  });

  const { data, error, isFetching, refetch } = useQuery({
    queryKey: [
      "admin-people",
      config.endpoint,
      page,
      pageSize,
      search,
      filter,
      channelFilter,
      effectiveSellerId,
    ],
    queryFn: () =>
      fetchList<T>(config.endpoint, {
        limit: pageSize,
        offset: (page - 1) * pageSize,
        search,
        filter,
        channel: channelFilter || undefined,
        sellerId: effectiveSellerId,
      }),
    placeholderData: (previous) => previous,
  });

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 sm:p-6">
      <header>
        <h2 className="font-heading text-2xl font-bold">{config.title}</h2>
        <p className="text-sm text-muted">{config.description}</p>
        {sellerId &&
        clearHref &&
        (!config.sellerFilter || selectedSellerId === String(sellerId)) ? (
          <div className="mt-3">
            <SellerFilterChip sellerId={sellerId} clearHref={clearHref} />
          </div>
        ) : null}
      </header>

      {config.overview?.(sellerId)}

      <div
        className={
          config.channelFilter
            ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_12rem_9rem]"
            : config.sellerFilter
              ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_14rem_12rem_9rem]"
              : "grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_9rem]"
        }
      >
        <TextInput
          aria-label={`Search ${config.title.toLowerCase()}`}
          placeholder="Search name, email or shop"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          leftIcon={<Search className="size-4" />}
        />
        {config.sellerFilter ? (
          <SelectDropdown
            aria-label="Filter by seller"
            value={selectedSellerId}
            onChange={(event) => {
              setSellerSelection({
                routeSellerId: sellerId,
                value: event.target.value,
              });
              setPage(1);
            }}
            options={[
              { label: "All sellers", value: "" },
              ...(sellerOptionsQuery.data ?? []),
            ]}
            disabled={sellerOptionsQuery.isLoading || sellerOptionsQuery.isError}
            helperText={
              sellerOptionsQuery.isLoading ? "Loading sellers..." : undefined
            }
            error={
              sellerOptionsQuery.isError
                ? "Seller list could not be loaded."
                : undefined
            }
          />
        ) : null}
        {config.channelFilter ? (
          <SelectDropdown
            aria-label="Filter by sales channel"
            value={channelFilter}
            onChange={(event) => {
              setChannelFilter(event.target.value);
              setPage(1);
            }}
            options={ITEM_CHANNEL_FILTERS}
          />
        ) : null}
        <SelectDropdown
          aria-label={config.filterLabel}
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value);
            setPage(1);
          }}
          options={config.filters}
        />
        <SelectDropdown
          aria-label="Rows per page"
          value={String(pageSize)}
          onChange={(event) => {
            setPageSize(Number(event.target.value));
            setPage(1);
          }}
          options={PAGE_SIZES.map((size) => ({
            label: `${size} per page`,
            value: String(size),
          }))}
        />
      </div>

      <DataTable
        caption={config.title}
        columns={config.columns}
        rows={data?.items ?? []}
        getRowKey={config.getKey}
        onRowClick={(row) => router.push(config.href(row))}
        isLoading={isFetching}
        error={error ? `${config.title} could not be loaded.` : null}
        onRetry={() => void refetch()}
        emptyMessage="Nothing matches these filters."
        pagination={{
          page,
          limit: pageSize,
          total: data?.total ?? 0,
          onPageChange: setPage,
        }}
      />
    </div>
  );
}

export const AdminCustomersPage = () => <PeopleListPage config={customerConfig} />;
export const AdminShopsPage = () => <PeopleListPage config={shopConfig} />;
export const AdminSellerProfilesPage = () => <PeopleListPage config={profileConfig} />;
export const AdminKycPage = () => <PeopleListPage config={kycConfig} />;
export const AdminPayoutAccountsPage = () => <PeopleListPage config={payoutConfig} />;

export function AdminPayoutsPage() {
  const [tab, setTab] = useState<"requests" | "accounts">("requests");
  return (
    <div>
      <div role="tablist" className="mx-auto flex max-w-screen-2xl gap-2 px-4 pt-4 sm:px-6 sm:pt-6">
        {(["requests", "accounts"] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ${
              tab === value ? "bg-primary text-primary-foreground" : "bg-surface text-muted"
            }`}
          >
            {value === "requests" ? "Payout requests" : "Payout accounts"}
          </button>
        ))}
      </div>
      {tab === "requests" ? (
        <PeopleListPage key="requests" config={payoutRequestConfig} />
      ) : (
        <PeopleListPage key="accounts" config={payoutConfig} />
      )}
    </div>
  );
}

export const AdminItemsPage = ({ sellerId }: { sellerId?: number }) => (
  <PeopleListPage config={itemConfig} sellerId={sellerId} clearHref="/admin/items" />
);
export const AdminServicesPage = () => <PeopleListPage config={serviceConfig} />;
const returnConfig: ListConfig<ReturnRow> = {
  endpoint: "returns",
  title: "Returns & refunds",
  description: "Return requests from customers, from request to refund.",
  filterLabel: "Return status",
  filters: [
    { label: "All returns", value: "" },
    { label: "Requested", value: "requested" },
    { label: "Approved", value: "approved" },
    { label: "Received", value: "received" },
    { label: "Refunded", value: "refunded" },
    { label: "Rejected", value: "rejected" },
    { label: "Cancelled", value: "cancelled" },
  ],
  href: (row) => `/admin/returns/${row.id}`,
  getKey: (row) => row.id,
  columns: [
    {
      key: "ref",
      header: "Return",
      primary: true,
      cell: (r) => person(r.reference, formatDate(r.created_at)),
    },
    { key: "item", header: "Item", cell: (r) => person(r.item_title, `Order ${r.order_reference}`) },
    { key: "customer", header: "Customer", cell: (r) => r.customer_name },
    { key: "seller", header: "Seller", cell: (r) => r.seller_name ?? "—" },
    { key: "reason", header: "Reason", cell: (r) => humanise(r.reason) },
    { key: "refund", header: "Refund", cell: (r) => <b>{formatMoney(r.refund_amount, "GBP")}</b> },
    { key: "status", header: "Status", cell: (r) => <StatusPill status={r.status} /> },
  ],
};

const place = (z: ZoneRow) =>
  [z.city, z.state, z.country_code].filter(Boolean).join(", ");

const emptyZoneRate = (): ZoneRate => ({
  min_weight_kg: 0,
  max_weight_kg: null,
  price_per_kg: 0,
  estimated_min_days: 1,
  estimated_max_days: 5,
});

function ZoneEditor({
  zone,
  onClose,
}: {
  zone: ZoneRow;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<ZoneUpdatePayload>({
    country_code: zone.country_code,
    place_id: zone.place_id,
    state: zone.state,
    city: zone.city,
    postal_code: zone.postal_code,
    contact_name: zone.contact_name,
    contact_email: zone.contact_email,
    contact_phone: zone.contact_phone,
    is_active: zone.is_active,
    rates: zone.rates.map((rate) => ({ ...rate })),
  });

  const update = useMutation({
    mutationFn: () => updateDeliveryZone(zone.id, values),
    onSuccess: async () => {
      toast.success("Delivery zone updated.");
      await queryClient.invalidateQueries({
        queryKey: ["admin-people", "delivery-zones"],
      });
      onClose();
    },
    onError: (error) => {
      const detail = axios.isAxiosError(error)
        ? error.response?.data?.detail
        : null;
      toast.error(
        typeof detail === "string" ? detail : "Could not update delivery zone.",
      );
    },
  });

  const updateLocation = (address: GooglePlaceAddress | null) => {
    if (!address) {
      setValues((current) => ({ ...current, place_id: null }));
      return;
    }
    setValues((current) => ({
      ...current,
      place_id: address.place_id,
      country_code: address.country_code,
      city: address.city || null,
      state: address.state || null,
      postal_code: address.postal_code || null,
    }));
  };

  const updateRate = (
    index: number,
    field: keyof ZoneRate,
    value: number | null,
  ) => {
    setValues((current) => ({
      ...current,
      rates: current.rates.map((rate, rateIndex) =>
        rateIndex === index ? { ...rate, [field]: value } : rate,
      ),
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-3 sm:p-6"
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !update.isPending) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="zone-editor-title"
        className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-background p-5 shadow-xl sm:p-7"
      >
        <h3 id="zone-editor-title" className="font-heading text-xl font-bold">
          Edit delivery zone
        </h3>
        <p className="mt-1 text-sm text-muted">
          {zone.shop_name} · {zone.owner_name}
        </p>
        <form
          className="mt-5 space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            update.mutate();
          }}
        >
          <Checkbox
            checked={values.is_active}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                is_active: event.target.checked,
              }))
            }
            label="This delivery zone is active"
          />
          <GooglePlaceAutocomplete
            label="Delivery country, state, or city"
            value={place(zone)}
            placeholder="Search for a country, state, or city"
            mode="location"
            onPlaceSelected={updateLocation}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="City"
              value={values.city ?? ""}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  city: event.target.value.trim() || null,
                }))
              }
            />
            <TextInput
              label="State / region"
              value={values.state ?? ""}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  state: event.target.value.trim() || null,
                }))
              }
            />
            <TextInput
              label="Postal code"
              value={values.postal_code ?? ""}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  postal_code: event.target.value.trim() || null,
                }))
              }
            />
            <TextInput
              label="Contact name"
              value={values.contact_name}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  contact_name: event.target.value,
                }))
              }
              required
            />
            <TextInput
              label="Contact email"
              type="email"
              value={values.contact_email}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  contact_email: event.target.value,
                }))
              }
              required
            />
            <PhoneInputGroup
              label="Contact phone"
              value={values.contact_phone}
              preferredCountryCode={values.country_code}
              onChange={(value) =>
                setValues((current) => ({
                  ...current,
                  contact_phone: value,
                }))
              }
              required
            />
          </div>
          <section className="space-y-3 rounded-xl border border-border p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="font-semibold">Weight bands</h4>
                <p className="text-xs text-muted">Rates are charged per kg.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="min-h-10 px-3 text-sm"
                onClick={() =>
                  setValues((current) => ({
                    ...current,
                    rates: [...current.rates, emptyZoneRate()],
                  }))
                }
              >
                <Plus className="size-4" aria-hidden="true" />
                Add rate
              </Button>
            </div>
            {values.rates.map((rate, index) => (
              <div
                key={index}
                className="grid gap-3 rounded-lg bg-surface p-3 sm:grid-cols-3"
              >
                <TextInput
                  label="Minimum kg"
                  type="number"
                  min="0"
                  step="0.001"
                  value={rate.min_weight_kg}
                  onChange={(event) =>
                    updateRate(index, "min_weight_kg", Number(event.target.value))
                  }
                  required
                />
                <TextInput
                  label="Maximum kg (blank = unlimited)"
                  type="number"
                  min="0"
                  step="0.001"
                  value={rate.max_weight_kg ?? ""}
                  onChange={(event) =>
                    updateRate(
                      index,
                      "max_weight_kg",
                      event.target.value ? Number(event.target.value) : null,
                    )
                  }
                />
                <TextInput
                  label="Price per kg"
                  type="number"
                  min="0"
                  step="0.0001"
                  value={rate.price_per_kg}
                  onChange={(event) =>
                    updateRate(index, "price_per_kg", Number(event.target.value))
                  }
                  required
                />
                <TextInput
                  label="Minimum delivery days"
                  type="number"
                  min="0"
                  value={rate.estimated_min_days}
                  onChange={(event) =>
                    updateRate(
                      index,
                      "estimated_min_days",
                      Number(event.target.value),
                    )
                  }
                  required
                />
                <TextInput
                  label="Maximum delivery days"
                  type="number"
                  min="0"
                  value={rate.estimated_max_days}
                  onChange={(event) =>
                    updateRate(
                      index,
                      "estimated_max_days",
                      Number(event.target.value),
                    )
                  }
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  className="self-end text-tertiary"
                  disabled={values.rates.length === 1}
                  aria-label={`Remove rate band ${index + 1}`}
                  onClick={() =>
                    setValues((current) => ({
                      ...current,
                      rates: current.rates.filter(
                        (_, rateIndex) => rateIndex !== index,
                      ),
                    }))
                  }
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Remove
                </Button>
              </div>
            ))}
          </section>
          {!values.place_id ? (
            <p role="alert" className="text-sm text-tertiary">
              Select a Google Maps location before saving.
            </p>
          ) : null}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={update.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={update.isPending}>
              Save zone
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ZoneActions({ zone }: { zone: ZoneRow }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const toggle = useMutation({
    mutationFn: () => setDeliveryZoneStatus(zone.id, !zone.is_active),
    onSuccess: async () => {
      toast.success(zone.is_active ? "Delivery zone deactivated." : "Delivery zone activated.");
      await queryClient.invalidateQueries({
        queryKey: ["admin-people", "delivery-zones"],
      });
    },
    onError: (error) => {
      const detail = axios.isAxiosError(error)
        ? error.response?.data?.detail
        : null;
      toast.error(
        typeof detail === "string" ? detail : "Could not change delivery zone status.",
      );
    },
  });

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-10 px-3 text-sm"
          onClick={(event) => {
            event.stopPropagation();
            setEditing(true);
          }}
        >
          <Pencil className="size-4" aria-hidden="true" />
          Edit
        </Button>
        <Button
          type="button"
          variant={zone.is_active ? "outline" : "primary"}
          className="min-h-10 px-3 text-sm"
          loading={toggle.isPending}
          onClick={(event) => {
            event.stopPropagation();
            toggle.mutate();
          }}
        >
          Set {zone.is_active ? "inactive" : "active"}
        </Button>
      </div>
      {editing ? <ZoneEditor zone={zone} onClose={() => setEditing(false)} /> : null}
    </>
  );
}

const zoneConfig: ListConfig<ZoneRow> = {
  endpoint: "delivery-zones",
  title: "Delivery zones & rates",
  description: "Where each seller ships from and what they charge per kg.",
  sellerFilter: true,
  filterLabel: "Zone status",
  filters: [
    { label: "All zones", value: "" },
    { label: "Active", value: "true" },
    { label: "Inactive", value: "false" },
  ],
  href: (row) => `/admin/people/sellers/${row.owner_id}`,
  getKey: (row) => row.id,
  columns: [
    {
      key: "zone",
      header: "Zone",
      primary: true,
      cell: (z) => person(place(z), z.postal_code ?? ""),
    },
    { key: "seller", header: "Seller", cell: (z) => person(z.shop_name, z.owner_name) },
    {
      key: "rates",
      header: "Rates (per kg)",
      cell: (z) =>
        z.rates.length ? (
          <ul className="space-y-0.5 text-xs">
            {z.rates.map((r) => (
              <li key={`${r.min_weight_kg}-${r.max_weight_kg}`}>
                {r.min_weight_kg}–{r.max_weight_kg ?? "∞"} kg ·{" "}
                <b>{formatMoney(r.price_per_kg, "GBP")}</b> · {r.estimated_min_days}–
                {r.estimated_max_days} days
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-muted">No rates set</span>
        ),
    },
    { key: "contact", header: "Contact", cell: (z) => person(z.contact_name, z.contact_phone) },
    {
      key: "status",
      header: "Status",
      cell: (z) => <StatusPill status={z.is_active ? "active" : "inactive"} />,
    },
    {
      key: "actions",
      header: "Actions",
      cell: (zone) => <ZoneActions zone={zone} />,
    },
  ],
};

export const AdminReturnsPage = ({ sellerId }: { sellerId?: number }) => (
  <PeopleListPage config={returnConfig} sellerId={sellerId} clearHref="/admin/returns" />
);
export const AdminDeliveryZonesPage = ({ sellerId }: { sellerId?: number }) => (
  <PeopleListPage config={zoneConfig} sellerId={sellerId} clearHref="/admin/delivery-zones" />
);
export const AdminShipmentsPage = ({ sellerId }: { sellerId?: number }) => (
  <PeopleListPage config={shipmentConfig} sellerId={sellerId} clearHref="/admin/shipments" />
);
