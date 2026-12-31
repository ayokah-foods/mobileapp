"use client";

import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import axios from "axios";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowDownToLine,
  Boxes,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Layers3,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import { downloadSellerListingsExport } from "@/services/listings";
import type {
  SellerCatalogChannel,
  SellerListing,
  SellerListingStatus,
} from "@/services/listings";
import toast from "react-hot-toast";

export type SellerItemAction = {
  type: "edit" | "media" | "stock" | "variants" | "delete";
  listing: SellerListing;
};

interface SellerItemsTableProps {
  mode: "overview" | "items" | "stock" | "variants";
  heading: string;
  description: string;
  items: SellerListing[];
  total: number;
  limit: number;
  page: number;
  isLoading: boolean;
  error: string | null;
  search: string;
  status: SellerListingStatus | "";
  listingType: "product" | "service" | "";
  onSearchChange: (value: string) => void;
  onStatusChange: (value: SellerListingStatus | "") => void;
  onTypeChange: (value: "product" | "service" | "") => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onAction: (action: SellerItemAction) => void;
  savingCatalogChannel: {
    listingId: number;
    channel: SellerCatalogChannel;
  } | null;
  onCatalogToggle: (
    listingId: number,
    channel: SellerCatalogChannel,
    enabled: boolean,
  ) => Promise<void>;
}

const statusOptions = [
  { label: "All statuses", value: "" },
  { label: "Active", value: "ACTIVE" },
  { label: "Draft", value: "DRAFT" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Archived", value: "ARCHIVED" },
];

const typeOptions = [
  { label: "All types", value: "" },
  { label: "Products", value: "product" },
  { label: "Services", value: "service" },
];

const LOW_STOCK_THRESHOLD = 5;

function getDownloadErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    return "The item export could not be downloaded. Please try again.";
  }
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "The item export could not be downloaded. Please try again.";
}

function saveBlob(blob: Blob, filename: string) {
  if (
    typeof document === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    throw new Error("File downloads are not available in this environment.");
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function getFrontendOrigin(): string | null {
  const domain = process.env.NEXT_PUBLIC_FRONTEND_DOMAIN?.trim();
  if (!domain) return null;
  try {
    const url = new URL(domain);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    ) return null;
    return url.origin;
  } catch {
    return null;
  }
}

function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function getVariationSummary(listing: SellerListing): string {
  const entries = Object.entries(listing.attributes ?? {}).filter(
    ([, values]) =>
      Array.isArray(values) &&
      values.every((value) => typeof value === "string") &&
      values.length > 0,
  );
  if (entries.length === 0) return "—";

  return entries
    .map(([name, values]) => `${name}: ${(values as string[]).join(", ")}`)
    .join(" · ");
}

function ActionIconButton({
  label,
  onClick,
  children,
  destructive = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={[
        "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border",
        "bg-background text-muted transition-colors hover:bg-surface hover:text-foreground",
        destructive ? "hover:border-tertiary/40 hover:text-tertiary" : "",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

export default function SellerItemsTable({
  mode,
  heading,
  description,
  items,
  total,
  limit,
  page,
  isLoading,
  error,
  search,
  status,
  listingType,
  onSearchChange,
  onStatusChange,
  onTypeChange,
  onPageChange,
  onRetry,
  onAction,
  savingCatalogChannel,
  onCatalogToggle,
}: SellerItemsTableProps) {
  const isOverview = mode === "overview";
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const firstItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const lastItem = Math.min(page * limit, total);
  const frontendOrigin = getFrontendOrigin();
  const [exporting, setExporting] = useState(false);

  async function handleDownloadExport() {
    setExporting(true);
    try {
      const { blob, filename } = await downloadSellerListingsExport();
      saveBlob(blob, filename);
      toast.success("Your item export is ready.");
    } catch (error) {
      toast.error(getDownloadErrorMessage(error));
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-background">
      <header className="flex flex-col gap-4 border-b border-border p-4 sm:p-5 lg:flex-row lg:items-end lg:justify-between">
        <div className={isOverview ? "w-full" : undefined}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold text-foreground">{heading}</h2>
            <div
              className={[
                "gap-2 sm:flex",
                isOverview ? "grid grid-cols-1" : "grid grid-cols-2",
              ].join(" ")}
            >
              {(isOverview || mode === "items") && (
                <Link
                  href="/seller/items/new"
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Plus size={16} aria-hidden="true" />
                  Add more
                </Link>
              )}
              {mode === "items" && (
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleDownloadExport()}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface disabled:opacity-50"
                >
                  <ArrowDownToLine
                    size={16}
                    className={exporting ? "animate-pulse" : ""}
                    aria-hidden="true"
                  />
                  {exporting ? "Exporting…" : "Export items"}
                </button>
              )}
            </div>
          </div>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        {!isOverview && (
          <div className="grid gap-3 sm:grid-cols-3 lg:w-[min(100%,42rem)]">
            <TextInput
              aria-label="Search items"
              placeholder="Search items"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              leftIcon={<Search size={17} aria-hidden="true" />}
              containerClassName="sm:col-span-3 lg:col-span-1"
            />
            <SelectDropdown
              aria-label="Filter by status"
              options={statusOptions}
              value={status}
              onChange={(event) =>
                onStatusChange(event.target.value as SellerListingStatus | "")
              }
            />
            <SelectDropdown
              aria-label="Filter by type"
              options={typeOptions}
              value={listingType}
              onChange={(event) =>
                onTypeChange(event.target.value as "product" | "service" | "")
              }
            />
          </div>
        )}
      </header>

      {!frontendOrigin && (
        <p role="alert" className="border-b border-border bg-tertiary/5 px-4 py-3 text-sm text-foreground sm:px-5">
          Item links are unavailable. Configure NEXT_PUBLIC_FRONTEND_DOMAIN as a valid HTTP(S) origin.
        </p>
      )}
      <div className="space-y-3 p-4 md:hidden" aria-busy={isLoading}>
        {isLoading ? (
          <p className="py-10 text-center text-sm text-muted">
            Loading your items…
          </p>
        ) : error ? (
          <div className="py-8 text-center">
            <p role="alert" className="text-sm text-tertiary">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 font-medium text-primary underline-offset-4 hover:underline"
            >
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center">
            <Package size={28} className="mx-auto text-muted" aria-hidden="true" />
            <p className="mt-3 font-medium text-foreground">
              {isOverview ? "No items yet" : "No items found"}
            </p>
            <p className="mt-1 text-sm text-muted">
              {isOverview
                ? "Add your first item to get started."
                : "Items you add to your shop will appear here."}
            </p>
          </div>
        ) : (
          items.map((item) => {
            const image =
              item.images?.find((listingImage) => listingImage.is_primary) ??
              item.images?.[0];
            const stockIsLow =
              item.stock_quantity > 0 &&
              item.stock_quantity < LOW_STOCK_THRESHOLD;
            const stockIsOut = item.stock_quantity === 0;

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-border bg-background p-4"
              >
                <div className="flex gap-3">
                  <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface text-muted">
                    {image?.url ? (
                      <Image
                        src={image.url}
                        alt=""
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    ) : (
                      <Package size={20} aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {item.sku ? `SKU ${item.sku}` : item.slug}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-surface px-2 py-1 text-[11px] capitalize text-muted">
                        {item.type}
                      </span>
                      <span className="rounded-full bg-surface px-2 py-1 text-[11px] capitalize text-muted">
                        {item.status.toLowerCase()}
                      </span>
                    </div>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
                  <div>
                    <dt className="text-xs text-muted">Price</dt>
                    <dd className="mt-1 font-medium text-foreground">
                      {formatPrice(item.sales_price ?? item.regular_price, item.currency)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Stock</dt>
                    <dd
                      className={[
                        "mt-1 font-medium",
                        stockIsOut
                          ? "text-tertiary"
                          : stockIsLow
                            ? "text-primary"
                            : "text-foreground",
                      ].join(" ")}
                    >
                      {item.stock_quantity}
                    </dd>
                  </div>
                </dl>

                {item.type === "product" && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {([
                      {
                        channel: "google",
                        label: "Google",
                        enabled: item.google_enabled,
                      },
                      {
                        channel: "meta",
                        label: "Meta",
                        enabled: item.meta_enabled,
                      },
                    ] as const).map(({ channel, label, enabled }) => (
                      <button
                        key={channel}
                        type="button"
                        disabled={savingCatalogChannel !== null}
                        aria-pressed={enabled}
                        onClick={() =>
                          void onCatalogToggle(item.id, channel, !enabled).catch(
                            () => undefined,
                          )
                        }
                        className={[
                          "inline-flex min-h-8 items-center rounded-lg border px-2 text-[11px] font-medium disabled:opacity-50",
                          enabled
                            ? "border-primary/30 bg-primary/10 text-primary"
                            : "border-border text-foreground",
                        ].join(" ")}
                      >
                        {label}{enabled ? " · Selected" : ""}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <div className="flex gap-1.5">
                    <ActionIconButton
                      label={`Update ${item.title}`}
                      onClick={() => onAction({ type: "edit", listing: item })}
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </ActionIconButton>
                    <ActionIconButton
                      label={`Update images and video for ${item.title}`}
                      onClick={() => onAction({ type: "media", listing: item })}
                    >
                      <ImagePlus size={16} aria-hidden="true" />
                    </ActionIconButton>
                    <ActionIconButton
                      label={`Update stock for ${item.title}`}
                      onClick={() => onAction({ type: "stock", listing: item })}
                    >
                      <Boxes size={16} aria-hidden="true" />
                    </ActionIconButton>
                    <ActionIconButton
                      label={`Update variations for ${item.title}`}
                      onClick={() => onAction({ type: "variants", listing: item })}
                    >
                      <Layers3 size={16} aria-hidden="true" />
                    </ActionIconButton>
                  </div>
                  <ActionIconButton
                    label={`Delete ${item.title}`}
                    destructive
                    onClick={() => onAction({ type: "delete", listing: item })}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </ActionIconButton>
                </div>
              </article>
            );
          })
        )}
      </div>
      <div className="hidden overflow-x-auto md:block" aria-busy={isLoading}>
        <table className="w-full min-w-215 text-left text-sm">
          <thead className="bg-surface text-xs font-semibold uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 sm:px-5">Item</th>
              <th scope="col" className="px-4 py-3">Type</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-4 py-3">Price</th>
              <th scope="col" className="px-4 py-3">Stock</th>
              <th scope="col" className="px-4 py-3">Variations</th>
              <th scope="col" className="px-4 py-3">Catalogs</th>
              <th scope="col" className="px-4 py-3 text-right sm:px-5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="px-5 py-12 text-center text-muted">
                  Loading your items…
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center">
                  <p role="alert" className="text-sm text-tertiary">{error}</p>
                  <button
                    type="button"
                    onClick={onRetry}
                    className="mt-3 font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Try again
                  </button>
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-12 text-center">
                  <Package size={28} className="mx-auto text-muted" aria-hidden="true" />
                  <p className="mt-3 font-medium text-foreground">
                    {isOverview ? "No items yet" : "No items found"}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {isOverview
                      ? "Add your first item to get started."
                      : "Items you add to your shop will appear here."}
                  </p>
                  {isOverview && (
                    <Link
                      href="/seller/items/new"
                      className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                    >
                      Add your first item
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  )}
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const image =
                  item.images?.find((listingImage) => listingImage.is_primary) ??
                  item.images?.[0];
                const stockIsLow =
                  item.stock_quantity > 0 &&
                  item.stock_quantity < LOW_STOCK_THRESHOLD;
                const stockIsOut = item.stock_quantity === 0;
                const showStockAlert = stockIsLow || stockIsOut;
                const itemUrl = frontendOrigin && item.slug.trim()
                  ? `${frontendOrigin}/item/${encodeURIComponent(item.slug)}`
                  : undefined;

                return (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-surface/60"
                  >
                    <td className="px-4 py-3 sm:px-5">
                      <a
                        href={itemUrl}
                        rel={itemUrl ? "noopener noreferrer" : undefined}
                        onClick={(event) => {
                          if (!itemUrl || !Capacitor.isNativePlatform()) return;
                          event.preventDefault();
                          void Browser.open({ url: itemUrl }).catch(() => {
                            toast.error("Could not open the item page. Please try again.");
                          });
                        }}
                        className={[
                          "flex min-w-56 items-center gap-3 rounded-xl",
                          itemUrl ? "group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" : "",
                        ].join(" ")}
                      >
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface text-muted">
                          {image?.url ? (
                            <Image
                              src={image.url}
                              alt=""
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          ) : (
                            <Package size={19} aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p
                              className={[
                                "max-w-56 truncate text-foreground",
                                itemUrl ? "group-hover:text-primary group-hover:underline" : "",
                                mode === "stock" && showStockAlert
                                  ? "font-bold"
                                  : "font-medium",
                              ].join(" ")}
                            >
                              {item.title}
                            </p>
                            {mode === "stock" && showStockAlert && (
                              <span
                                className={[
                                  "inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold",
                                  stockIsOut
                                    ? "bg-tertiary/10 text-tertiary"
                                    : "bg-amber-100 text-amber-900",
                                ].join(" ")}
                              >
                                {stockIsOut ? "Out of stock" : "Low stock"}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-muted">
                            {item.sku ? `SKU ${item.sku}` : item.slug}
                          </p>
                          {!item.slug.trim() && (
                            <p className="mt-0.5 text-xs text-tertiary">Item link unavailable: missing slug.</p>
                          )}
                        </div>
                      </a>
                    </td>
                    <td className="px-4 py-3 capitalize text-muted">{item.type}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-foreground">
                        {item.status.toLowerCase()}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">
                      {formatPrice(item.sales_price ?? item.regular_price, item.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          item.stock_quantity === 0
                            ? "font-medium text-tertiary"
                            : stockIsLow
                              ? "font-medium text-primary"
                              : "text-foreground"
                        }
                      >
                        {mode === "stock"
                          ? item.stock_quantity
                          : item.stock_quantity === 0
                          ? "Out of stock"
                          : stockIsLow
                            ? `Low · ${item.stock_quantity}`
                            : item.stock_quantity}
                      </span>
                    </td>
                    <td className="max-w-52 px-4 py-3 text-xs text-muted">
                      <span className="line-clamp-2">{getVariationSummary(item)}</span>
                    </td>
                    <td className="px-4 py-3">
                      {item.type === "product" ? (
                        <div className="flex max-w-56 flex-wrap gap-1.5">
                          {(
                            [
                              {
                                channel: "google",
                                label: "Google",
                                enabled: item.google_enabled,
                                status: item.google_status,
                              },
                              {
                                channel: "meta",
                                label: "Meta",
                                enabled: item.meta_enabled,
                                status: item.meta_status,
                              },
                            ] satisfies {
                              channel: SellerCatalogChannel;
                              label: string;
                              enabled: boolean;
                              status: string;
                            }[]
                          ).map(({ channel, label, enabled, status }) => {
                            const isSaving =
                              savingCatalogChannel?.listingId === item.id &&
                              savingCatalogChannel.channel === channel;
                            return (
                              <div key={channel} className="space-y-0.5">
                                <button
                                  type="button"
                                  disabled={savingCatalogChannel !== null}
                                  aria-pressed={enabled}
                                  aria-label={`${enabled ? "Remove from" : "Send to"} ${label}`}
                                  onClick={() =>
                                    void onCatalogToggle(
                                      item.id,
                                      channel,
                                      !enabled,
                                    ).catch(() => undefined)
                                  }
                                  className={[
                                    "inline-flex min-h-8 items-center rounded-lg border px-2 text-[11px] font-medium transition-colors disabled:opacity-50",
                                    enabled
                                      ? "border-primary/30 bg-primary/10 text-primary"
                                      : "border-border text-foreground hover:bg-surface",
                                  ].join(" ")}
                                >
                                  {isSaving
                                    ? "Saving…"
                                    : `${label}${enabled ? " · Selected" : ""}`}
                                </button>
                                {(enabled || status === "pending_removal") && (
                                  <p className="text-[10px] capitalize text-muted">
                                    {status.replaceAll("_", " ")}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-xs text-muted">Products only</span>
                      )}
                    </td>
                    <td className="px-4 py-3 sm:px-5">
                      <div className="flex justify-end gap-1.5">
                        <ActionIconButton
                          label={`Update ${item.title}`}
                          onClick={() => onAction({ type: "edit", listing: item })}
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </ActionIconButton>
                        <ActionIconButton
                          label={`Update images and video for ${item.title}`}
                          onClick={() => onAction({ type: "media", listing: item })}
                        >
                          <ImagePlus size={16} aria-hidden="true" />
                        </ActionIconButton>
                        <ActionIconButton
                          label={`Update stock for ${item.title}`}
                          onClick={() => onAction({ type: "stock", listing: item })}
                        >
                          <Boxes size={16} aria-hidden="true" />
                        </ActionIconButton>
                        <ActionIconButton
                          label={`Manage variations for ${item.title}`}
                          onClick={() => onAction({ type: "variants", listing: item })}
                        >
                          <Layers3 size={16} aria-hidden="true" />
                        </ActionIconButton>
                        <ActionIconButton
                          label={`Delete ${item.title}`}
                          onClick={() => onAction({ type: "delete", listing: item })}
                          destructive
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </ActionIconButton>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {isOverview ? (
        total > limit && (
          <div className="border-t border-border p-4 text-center sm:p-5">
            <Link
              href="/seller/items"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface"
            >
              More items <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )
      ) : (
        <footer className="flex flex-col gap-3 border-t border-border px-4 py-3 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p>
            Showing {firstItem}–{lastItem} of {total}
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1 || isLoading}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground disabled:opacity-40"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span className="min-w-20 text-center">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              aria-label="Next page"
              disabled={page >= totalPages || isLoading}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground disabled:opacity-40"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </footer>
      )}
    </section>
  );
}
