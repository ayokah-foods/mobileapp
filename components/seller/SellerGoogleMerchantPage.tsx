"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import axios from "axios";
import { ChevronLeft, ChevronRight, Save } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import {
  fetchSellerGoogleProducts,
  saveSellerGoogleProduct,
  searchGoogleMerchantCategories,
  type GoogleMerchantProduct,
} from "@/services/googleMerchant";

const pageSize = 10;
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

function messageFromError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  return "Could not update this Google Merchant product.";
}

function changed(product: GoogleMerchantProduct, saved: GoogleMerchantProduct) {
  return (
    product.google_enabled !== saved.google_enabled ||
    product.brand !== saved.brand ||
    product.gtin !== saved.gtin ||
    product.mpn !== saved.mpn ||
    product.condition !== saved.condition ||
    product.google_product_category !== saved.google_product_category ||
    product.age_group !== saved.age_group
  );
}

export default function SellerGoogleMerchantPage() {
  const [products, setProducts] = useState<GoogleMerchantProduct[]>([]);
  const [saved, setSaved] = useState<GoogleMerchantProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [categoryOptions, setCategoryOptions] = useState<
    Record<number, string[]>
  >({});

  useEffect(() => {
    const controller = new AbortController();
    fetchSellerGoogleProducts(
      { limit: pageSize, offset: (page - 1) * pageSize },
      controller.signal,
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        setProducts(result.items);
        setSaved(result.items);
        setTotal(result.total);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const detail = axios.isAxiosError(error)
          ? error.response?.data?.detail
          : null;
        setLoadError(
          typeof detail === "string"
            ? detail
            : "Could not load your product settings.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, reloadKey]);

  function update(
    listingId: number,
    field: keyof GoogleMerchantProduct,
    value: string | boolean | null,
  ) {
    setProducts((current) =>
      current.map((product) =>
        product.listing_id === listingId
          ? { ...product, [field]: value }
          : product,
      ),
    );
  }

  async function save(product: GoogleMerchantProduct) {
    setSavingId(product.listing_id);
    try {
      const updated = await saveSellerGoogleProduct(product.listing_id, {
        google_enabled: product.google_enabled,
        brand: product.brand,
        gtin: product.gtin,
        mpn: product.mpn,
        condition: product.condition,
        google_product_category: product.google_product_category,
        age_group: product.age_group,
      });
      setProducts((current) =>
        current.map((item) =>
          item.listing_id === updated.listing_id ? updated : item,
        ),
      );
      setSaved((current) =>
        current.map((item) =>
          item.listing_id === updated.listing_id ? updated : item,
        ),
      );
      toast.success(
        updated.google_enabled
          ? `${updated.title} is selected for Ayokah’s next Google sync.`
          : `${updated.title} is not selected for Google.`,
      );
    } catch (error) {
      toast.error(messageFromError(error));
    } finally {
      setSavingId(null);
    }
  }

  function suggestCategories(listingId: number, query: string) {
    if (query.trim().length < 2) {
      setCategoryOptions((current) => ({ ...current, [listingId]: [] }));
      return;
    }
    void searchGoogleMerchantCategories(query)
      .then((result) =>
        setCategoryOptions((current) => ({ ...current, [listingId]: result })),
      )
      .catch(() =>
        setCategoryOptions((current) => ({ ...current, [listingId]: [] })),
      );
  }

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-primary">Sales channels</p>
        <h1 className="font-heading text-3xl font-bold">Google Shopping</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted">
          Select the physical products you want Ayokah to send to its Google
          Merchant Center. Keep identifiers, categories, and product details
          accurate so Google can review the items.
        </p>
      </header>

      {loading ? (
        <p role="status" className="text-sm text-muted">
          Loading your products…
        </p>
      ) : loadError ? (
        <div className="rounded-2xl border border-border p-5" role="alert">
          <p className="text-sm">{loadError}</p>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => {
              setLoadError(null);
              setReloadKey((key) => key + 1);
            }}
          >
            Try again
          </Button>
        </div>
      ) : products.length === 0 ? (
        <p className="rounded-2xl border border-border p-5 text-sm text-muted">
          Add a physical product first, then choose it for Google Shopping here.
        </p>
      ) : (
        <ul className="space-y-4">
          {products.map((product) => {
            const original = saved.find(
              (item) => item.listing_id === product.listing_id,
            );
            const busy = savingId === product.listing_id;
            const suggestions = categoryOptions[product.listing_id] ?? [];
            return (
              <li
                key={product.listing_id}
                className="space-y-4 rounded-3xl border border-border bg-background p-5 sm:p-6"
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
                    <p className="text-xs text-muted">
                      {product.sku ? `SKU ${product.sku} · ` : ""}
                      <span className="capitalize">
                        {product.google_status.replaceAll("_", " ")}
                      </span>
                    </p>
                  </div>
                  <Checkbox
                    label="Send to Google"
                    checked={product.google_enabled}
                    disabled={busy}
                    onChange={(event) =>
                      update(
                        product.listing_id,
                        "google_enabled",
                        event.target.checked,
                      )
                    }
                  />
                </div>

                {product.google_enabled && (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <TextInput
                      label="Brand"
                      value={product.brand ?? ""}
                      disabled={busy}
                      onChange={(event) =>
                        update(product.listing_id, "brand", event.target.value)
                      }
                      helperText="Defaults to your shop name."
                    />
                    <TextInput
                      label="GTIN / barcode"
                      value={product.gtin ?? ""}
                      disabled={busy}
                      onChange={(event) =>
                        update(product.listing_id, "gtin", event.target.value)
                      }
                    />
                    <TextInput
                      label="Manufacturer part number"
                      value={product.mpn ?? ""}
                      disabled={busy}
                      onChange={(event) =>
                        update(product.listing_id, "mpn", event.target.value)
                      }
                      helperText="Use the manufacturer's MPN, not your internal SKU."
                    />
                    <div className="relative sm:col-span-2 lg:col-span-3">
                      <TextInput
                        label="Google product category"
                        value={product.google_product_category ?? ""}
                        disabled={busy}
                        autoComplete="off"
                        onChange={(event) => {
                          update(
                            product.listing_id,
                            "google_product_category",
                            event.target.value,
                          );
                          suggestCategories(
                            product.listing_id,
                            event.target.value,
                          );
                        }}
                        helperText="Type a category and select a Google taxonomy suggestion."
                      />
                      {suggestions.length > 0 && (
                        <ul className="absolute inset-x-0 z-10 mt-1 max-h-56 overflow-y-auto rounded-xl border border-border bg-background shadow-lg">
                          {suggestions.map((category) => (
                            <li key={category}>
                              <button
                                type="button"
                                className="w-full px-3 py-2 text-left text-sm hover:bg-surface"
                                onClick={() => {
                                  update(
                                    product.listing_id,
                                    "google_product_category",
                                    category,
                                  );
                                  setCategoryOptions((current) => ({
                                    ...current,
                                    [product.listing_id]: [],
                                  }));
                                }}
                              >
                                {category.split(" > ").join(" › ")}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <SelectDropdown
                      label="Condition"
                      options={conditionOptions}
                      value={product.condition}
                      disabled={busy}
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
                      options={ageGroupOptions}
                      value={product.age_group ?? ""}
                      disabled={busy}
                      onChange={(event) =>
                        update(
                          product.listing_id,
                          "age_group",
                          event.target.value || null,
                        )
                      }
                    />
                  </div>
                )}

                {product.google_enabled && product.warnings.length > 0 && (
                  <ul className="list-disc space-y-1 rounded-xl border border-tertiary/20 bg-tertiary/5 p-4 pl-8 text-xs text-tertiary">
                    {product.warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                )}
                {product.google_last_error && (
                  <p role="alert" className="text-sm text-tertiary">
                    {product.google_last_error}
                  </p>
                )}
                <div className="flex justify-end">
                  <Button
                    type="button"
                    disabled={busy || !original || !changed(product, original)}
                    loading={busy}
                    onClick={() => void save(product)}
                  >
                    <Save className="size-4" aria-hidden="true" />
                    Save
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !loadError && total > pageSize && (
        <footer className="flex items-center justify-between gap-3 text-sm text-muted">
          <p>
            Showing {(page - 1) * pageSize + 1}–
            {Math.min(page * pageSize, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              aria-label="Previous products page"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </Button>
            <span>Page {page} of {Math.ceil(total / pageSize)}</span>
            <Button
              type="button"
              variant="outline"
              disabled={page >= Math.ceil(total / pageSize)}
              onClick={() => setPage((current) => current + 1)}
              aria-label="Next products page"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </Button>
          </div>
        </footer>
      )}
    </div>
  );
}
