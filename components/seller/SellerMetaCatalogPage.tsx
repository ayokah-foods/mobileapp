"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import axios from "axios";
import { Save, Share2 } from "lucide-react";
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

function errorText(error: unknown) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : "Could not update this product.";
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

  return (
    <>
      <TextInput
        label="Google / Meta product category"
        value={value}
        list={id}
        autoComplete="off"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        helperText="Start typing, then pick a suggestion."
      />
      <datalist id={id}>
        {options.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>
    </>
  );
}

export default function SellerMetaCatalogPage() {
  const [products, setProducts] = useState<SellerMetaCatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetchSellerMetaCatalogProducts()
      .then((items) => {
        if (active) setProducts(items);
      })
      .catch((error: unknown) => {
        if (active) toast.error(errorText(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
      const saved = await saveSellerMetaCatalogProduct(product.listing_id, {
        meta_enabled: product.meta_enabled,
        brand: product.brand,
        gtin: product.gtin,
        mpn: product.mpn,
        condition: product.condition,
        google_product_category: product.google_product_category,
        age_group: product.age_group,
      });
      setProducts((current) =>
        current.map((item) =>
          item.listing_id === product.listing_id ? saved : item,
        ),
      );
      toast.success(
        saved.meta_enabled
          ? `${saved.title} is opted in for Ayokah's next Meta catalog sync.`
          : `${saved.title} was removed from future Meta syncs.`,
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
        <p className="text-sm text-muted">Loading your products...</p>
      ) : products.length === 0 ? (
        <p className="rounded-2xl border border-border bg-background p-5 text-sm text-muted">
          Add a product first, then come back to share it on Facebook and
          Instagram.
        </p>
      ) : (
        <ul className="space-y-4">
          {products.map((product) => {
            const busy = savingId === product.listing_id;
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
                      {product.meta_status.replaceAll("_", " ")}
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
                    disabled={busy}
                    loading={busy}
                    onClick={() => save(product)}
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
    </div>
  );
}
