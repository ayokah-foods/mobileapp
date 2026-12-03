"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import axios from "axios";
import { ChevronLeft, ChevronRight, Save, Share2 } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import {
  fetchSellerMetaCatalogProducts,
  saveSellerMetaCatalogProduct,
  searchMetaCatalogCategories,
  type SellerMetaCatalogProduct,
} from "@/services/metaCatalog";

const conditionOptions = [
  { value: "new", label: "New" },
  { value: "refurbished", label: "Refurbished" },
  { value: "used", label: "Used" },
];

const ageGroupOptions = [
  { value: "", label: "Not applicable" },
  { value: "newborn", label: "Newborn" },
  { value: "infant", label: "Infant" },
  { value: "toddler", label: "Toddler" },
  { value: "kids", label: "Kids" },
  { value: "adult", label: "Adult" },
];

const statusLabels: Record<string, string> = {
  submitted: "Sent to Meta",
  pending_sync: "Waiting to be sent",
  pending_removal: "Waiting to be removed",
  failed: "Needs attention",
};

const editableFields = [
  "meta_enabled",
  "brand",
  "mpn",
  "gtin",
  "condition",
  "google_product_category",
  "age_group",
] as const;

const PAGE_SIZE = 10;

function ProductListSkeleton() {
  return (
    <div role="status" aria-label="Loading your products" aria-busy="true">
      <span className="sr-only">Loading your products</span>
      <ul aria-hidden="true" className="space-y-4">
        {Array.from({ length: 4 }, (_, index) => (
          <li
            key={index}
            className="animate-pulse rounded-3xl border border-border bg-background p-5 sm:p-6"
          >
            <div className="flex items-center gap-4">
              <span className="size-16 shrink-0 rounded-xl bg-surface" />
              <div className="min-w-0 flex-1 space-y-2">
                <span className="block h-5 w-2/3 rounded bg-surface" />
                <span className="block h-3 w-1/3 rounded bg-surface" />
              </div>
              <span className="h-6 w-16 shrink-0 rounded-lg bg-surface" />
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <span className="h-14 rounded-xl bg-surface" />
              <span className="h-14 rounded-xl bg-surface" />
              <span className="h-14 rounded-xl bg-surface" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function isChanged(
  product: SellerMetaCatalogProduct,
  saved: SellerMetaCatalogProduct | undefined,
) {
  return (
    !saved ||
    editableFields.some((field) => (product[field] ?? "") !== (saved[field] ?? ""))
  );
}

function errorText(error: unknown) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : "Could not update this product.";
}

function loadErrorText(error: unknown) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : "Could not load your products.";
}

function CategoryInput({
  id,
  value,
  disabled,
  onChange,
}: {
  id: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const [options, setOptions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 2) return;
    let active = true;
    const timer = setTimeout(() => {
      searchMetaCatalogCategories(query)
        .then((items) => {
          if (active) setOptions(items);
        })
        .catch(() => {
          if (active) setOptions([]);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [value]);

  const showOptions =
    open && options.length > 0 && !options.includes(value.trim());

  return (
    <div className="relative sm:col-span-2 lg:col-span-3">
      <TextInput
        label="Google / Meta product category"
        value={value}
        autoComplete="off"
        disabled={disabled}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(event) => onChange(event.target.value)}
        helperText={
          value && options.includes(value)
            ? undefined
            : "Start typing (e.g. flour, phones), then pick a suggestion."
        }
      />
      {value && options.includes(value) && (
        <p className="mt-1 break-words text-xs text-primary">
          {value.split(" > ").join("  ›  ")}
        </p>
      )}
      {showOptions && (
        <ul
          id={id}
          className="absolute inset-x-0 z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-border bg-background shadow-lg"
        >
          {options.map((option) => (
            <li key={option}>
              <button
                type="button"
                className="w-full break-words px-3 py-2.5 text-left text-sm hover:bg-surface"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                {option.split(" > ").join("  ›  ")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SellerMetaCatalogPage() {
  const [products, setProducts] = useState<SellerMetaCatalogProduct[]>([]);
  const [saved, setSaved] = useState<SellerMetaCatalogProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchSellerMetaCatalogProducts(
      { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setProducts(result.items);
          setSaved(result.items);
          setTotal(result.total);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          const message = loadErrorText(error);
          setLoadError(message);
          toast.error(message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
    };
  }, [page, reloadKey]);

  function update(
    id: number,
    field: keyof SellerMetaCatalogProduct,
    value: string | boolean | null,
  ) {
    setProducts((current) =>
      current.map((product) =>
        product.listing_id === id
          ? { ...product, [field]: value }
          : product,
      ),
    );
  }

  async function save(product: SellerMetaCatalogProduct) {
    setSavingId(product.listing_id);
    try {
      const savedProduct = await saveSellerMetaCatalogProduct(product.listing_id, {
        meta_enabled: product.meta_enabled,
        brand: product.brand,
        gtin: product.gtin,
        mpn: product.mpn,
        condition: product.condition,
        google_product_category: product.google_product_category,
        age_group: product.age_group,
      });
      const replace = (current: SellerMetaCatalogProduct[]) =>
        current.map((item) =>
          item.listing_id === product.listing_id ? savedProduct : item,
        );
      setProducts(replace);
      setSaved(replace);
      toast.success(
        savedProduct.meta_enabled
          ? `${savedProduct.title} is opted in for Ayokah's next Meta catalog sync.`
          : savedProduct.meta_status === "pending_removal"
            ? `${savedProduct.title} will be removed from Meta in the next sync. Tick Share again to keep it.`
            : `${savedProduct.title} is not shared.`,
      );
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6">
      <header className="flex gap-3">
        <span className="admin-metric-card__icon">
          <Share2 className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
            Integrations
          </p>
          <h1 className="font-heading text-3xl font-bold">
            Facebook &amp; Instagram
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
            Tick the products you want to show on Facebook and Instagram
            shops, then save. Ayokah sends them in the next sync. You
            don&apos;t need a personal Facebook account.
          </p>
        </div>
      </header>

      {loading ? (
        <ProductListSkeleton />
      ) : loadError ? (
        <div className="rounded-2xl border border-border bg-background p-5 text-sm">
          <p role="alert" className="text-tertiary">
            {loadError}
          </p>
          <button
            type="button"
            className="mt-3 font-medium text-primary underline-offset-4 hover:underline"
            onClick={() => {
              setLoading(true);
              setReloadKey((current) => current + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : products.length === 0 ? (
        <p className="rounded-2xl border border-border bg-background p-5 text-sm text-muted">
          Add a product first, then come back to share it on Facebook and
          Instagram.
        </p>
      ) : (
        <ul className="space-y-4">
          {products.map((product) => {
            const busy = savingId === product.listing_id;
            const changed = isChanged(
              product,
              saved.find((item) => item.listing_id === product.listing_id),
            );
            const alreadySent =
              !changed && product.meta_enabled && product.meta_status === "submitted";
            return (
              <li
                key={product.listing_id}
                className="rounded-3xl border border-border bg-background p-5 sm:p-6"
              >
                <div className="flex items-center gap-4">
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt=""
                      width={64}
                      height={64}
                      className="size-16 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="size-16 shrink-0 rounded-xl bg-surface" />
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-heading text-lg font-bold">
                      {product.title}
                    </h2>
                    <p className="text-xs capitalize text-muted">
                      {product.meta_enabled || product.meta_status === "pending_removal"
                        ? (statusLabels[product.meta_status] ?? "Not sent yet")
                        : "Not shared"}
                    </p>
                  </div>
                  <Checkbox
                    label="Share"
                    containerClassName="shrink-0"
                    checked={product.meta_enabled}
                    disabled={busy}
                    onChange={(event) =>
                      update(
                        product.listing_id,
                        "meta_enabled",
                        event.target.checked,
                      )
                    }
                  />
                </div>

                {product.meta_enabled && (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <TextInput
                      label="Brand"
                      value={product.brand ?? ""}
                      disabled={busy}
                      onChange={(event) =>
                        update(product.listing_id, "brand", event.target.value)
                      }
                      helperText="Brand name. Defaults to shop name."
                    />
                    <TextInput
                      label="MPN"
                      value={product.mpn ?? ""}
                      disabled={busy}
                      onChange={(event) =>
                        update(product.listing_id, "mpn", event.target.value)
                      }
                      helperText="Model number. Defaults to SKU."
                    />
                    <TextInput
                      label="Barcode (GTIN / EAN / ISBN)"
                      value={product.gtin ?? ""}
                      disabled={busy}
                      onChange={(event) =>
                        update(product.listing_id, "gtin", event.target.value)
                      }
                      helperText="Optional — barcode no from packaging."
                    />
                    <CategoryInput
                      id={`category-${product.listing_id}`}
                      value={product.google_product_category ?? ""}
                      disabled={busy}
                      onChange={(value) =>
                        update(
                          product.listing_id,
                          "google_product_category",
                          value,
                        )
                      }
                    />
                    <div className="grid grid-cols-2 gap-4 sm:col-span-2 lg:col-span-3">
                      <SelectDropdown
                        label="Condition"
                        disabled={busy}
                        options={conditionOptions}
                        value={product.condition}
                        onChange={(event) =>
                          update(
                            product.listing_id,
                            "condition",
                            event.target.value,
                          )
                        }
                      />
                      <SelectDropdown
                        label="Age group"
                        disabled={busy}
                        options={ageGroupOptions}
                        value={product.age_group ?? ""}
                        onChange={(event) =>
                          update(
                            product.listing_id,
                            "age_group",
                            event.target.value || null,
                          )
                        }
                      />
                    </div>
                  </div>
                )}

                {product.meta_enabled && product.warnings.length > 0 && (
                  <ul className="mt-4 list-disc space-y-1 rounded-xl border border-tertiary/20 bg-tertiary/5 p-4 pl-8 text-xs text-tertiary">
                    {product.warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                )}
                {product.meta_last_error && (
                  <p className="mt-3 text-sm text-tertiary">
                    {product.meta_last_error}
                  </p>
                )}

                <div className="mt-4 flex justify-end">
                  <Button
                    type="button"
                    disabled={busy || !changed}
                    loading={busy}
                    onClick={() => save(product)}
                  >
                    <Save className="size-4" aria-hidden="true" />
                    {alreadySent ? "Already sent" : "Save"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {!loading && !loadError && total > PAGE_SIZE && (
        <footer className="flex flex-col gap-3 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            Showing {(page - 1) * PAGE_SIZE + 1}–
            {Math.min((page - 1) * PAGE_SIZE + products.length, total)} of {total}
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              aria-label="Previous products page"
              disabled={page <= 1 || loading}
              onClick={() => {
                setLoadError(null);
                setLoading(true);
                setPage((current) => current - 1);
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground disabled:opacity-40"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span className="min-w-20 text-center">
              Page {page} of {Math.ceil(total / PAGE_SIZE)}
            </span>
            <button
              type="button"
              aria-label="Next products page"
              disabled={page >= Math.ceil(total / PAGE_SIZE) || loading}
              onClick={() => {
                setLoadError(null);
                setLoading(true);
                setPage((current) => current + 1);
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground disabled:opacity-40"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
