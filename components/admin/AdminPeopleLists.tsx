"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { formatDate, formatMoney } from "@/components/admin/AdminOrdersPage";
import { StatusPill } from "@/components/admin/StatusPill";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import {
  fetchList,
  type CustomerRow,
  type KycRow,
  type ListEndpoint,
  type PayoutAccountRow,
  type PayoutRequestRow,
  type SellerProfileRow,
  type ShopRow,
} from "@/services/adminPeople";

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
  columns: DataTableColumn<T>[];
  href: (row: T) => string;
  getKey: (row: T) => number;
}

const person = (name: string, email: string) => (
  <div className="min-w-0">
    <p className="truncate font-medium">{name}</p>
    <p className="truncate text-xs text-muted">{email}</p>
  </div>
);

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
  { key: "net", header: "Net payout", cell: (p) => <b>{formatMoney(p.net_amount, p.currency)}</b> },
  { key: "gross", header: "Gross", cell: (p) => formatMoney(p.gross_amount, p.currency) },
  { key: "fee", header: "Commission", cell: (p) => formatMoney(p.commission_amount, p.currency) },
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

function PeopleListPage<T>({ config }: { config: ListConfig<T> }) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["admin-people", config.endpoint, page, pageSize, search, filter],
    queryFn: () =>
      fetchList<T>(config.endpoint, {
        limit: pageSize,
        offset: (page - 1) * pageSize,
        search,
        filter,
      }),
    placeholderData: (previous) => previous,
  });

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 sm:p-6">
      <header>
        <h2 className="font-heading text-2xl font-bold">{config.title}</h2>
        <p className="text-sm text-muted">{config.description}</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_9rem]">
        <TextInput
          aria-label={`Search ${config.title.toLowerCase()}`}
          placeholder="Search name, email or shop"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          leftIcon={<Search className="size-4" />}
        />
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
