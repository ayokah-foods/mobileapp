"use client";

import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/common/Button";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import type {
  GlobalAttribute,
  SellerListingStatus,
} from "@/services/listings";
import type { SellerItemAction } from "./SellerItemsTable";

export type SellerItemActionSubmission =
  | {
      type: "edit";
      title: string;
      regular_price: number;
      sales_price: number | null;
      status: SellerListingStatus;
    }
  | { type: "stock"; stock_quantity: number }
  | { type: "variants"; attributes: Record<string, unknown> }
  | { type: "delete" };

interface SellerItemActionDialogProps {
  action: SellerItemAction;
  attributes: GlobalAttribute[] | null;
  attributesLoading: boolean;
  attributesError: string | null;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (submission: SellerItemActionSubmission) => void;
}

const listingStatusOptions = [
  { label: "Active", value: "ACTIVE" },
  { label: "Draft", value: "DRAFT" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Archived", value: "ARCHIVED" },
];

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function getInitialSelections(
  attributes: Record<string, unknown> | null,
): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(attributes ?? {}).filter(([, values]) => isStringArray(values)),
  ) as Record<string, string[]>;
}

function getVariationAttributes(attributes: GlobalAttribute[] | null) {
  return (attributes ?? []).filter(
    (attribute) =>
      attribute.is_active &&
      (attribute.slug === "color" || attribute.name.toLowerCase().includes("size")),
  );
}

export default function SellerItemActionDialog({
  action,
  attributes,
  attributesLoading,
  attributesError,
  isSaving,
  onClose,
  onSubmit,
}: SellerItemActionDialogProps) {
  const [title, setTitle] = useState(action.listing.title);
  const [regularPrice, setRegularPrice] = useState(
    String(action.listing.regular_price),
  );
  const [salesPrice, setSalesPrice] = useState(
    action.listing.sales_price === null ? "" : String(action.listing.sales_price),
  );
  const [status, setStatus] = useState<SellerListingStatus>(action.listing.status);
  const [stockQuantity, setStockQuantity] = useState(
    String(action.listing.stock_quantity),
  );
  const [selectedValues, setSelectedValues] = useState<Record<string, string[]>>(
    () => getInitialSelections(action.listing.attributes),
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSaving) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  const titleByAction = {
    edit: "Update item",
    stock: "Update stock",
    variants: "Manage variations",
    delete: "Delete item",
  } satisfies Record<SellerItemAction["type"], string>;

  function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({
      type: "edit",
      title: title.trim(),
      regular_price: Number(regularPrice),
      sales_price: salesPrice === "" ? null : Number(salesPrice),
      status,
    });
  }

  function submitStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({ type: "stock", stock_quantity: Number(stockQuantity) });
  }

  function submitVariations(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const managedSlugs = new Set(
      getVariationAttributes(attributes).map((attribute) => attribute.slug),
    );
    const preservedAttributes = Object.fromEntries(
      Object.entries(action.listing.attributes ?? {}).filter(
        ([slug]) => !managedSlugs.has(slug),
      ),
    );
    const selected = Object.fromEntries(
      Object.entries(selectedValues).filter(
        ([slug, values]) => managedSlugs.has(slug) && values.length > 0,
      ),
    );
    onSubmit({
      type: "variants",
      attributes: { ...preservedAttributes, ...selected },
    });
  }

  function toggleValue(slug: string, value: string, checked: boolean) {
    setSelectedValues((current) => {
      const currentValues = current[slug] ?? [];
      const nextValues = checked
        ? [...new Set([...currentValues, value])]
        : currentValues.filter((currentValue) => currentValue !== value);
      return { ...current, [slug]: nextValues };
    });
  }

  const listing = action.listing;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="seller-item-dialog-title"
        className="max-h-[min(90vh,48rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-background shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border p-5">
          <div>
            <h2
              id="seller-item-dialog-title"
              className="text-lg font-semibold text-foreground"
            >
              {titleByAction[action.type]}
            </h2>
            <p className="mt-1 truncate text-sm text-muted">{listing.title}</p>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-2 text-muted hover:bg-surface hover:text-foreground disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {action.type === "edit" && (
          <form onSubmit={submitEdit} className="space-y-4 p-5">
            <TextInput
              label="Item name"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              maxLength={255}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label={`Price (${listing.currency})`}
                type="number"
                min="0.01"
                step="0.01"
                value={regularPrice}
                onChange={(event) => setRegularPrice(event.target.value)}
                required
              />
              <TextInput
                label={`Sale price (${listing.currency})`}
                type="number"
                min="0.01"
                step="0.01"
                value={salesPrice}
                onChange={(event) => setSalesPrice(event.target.value)}
                helperText="Leave blank to remove the sale price."
              />
            </div>
            <SelectDropdown
              label="Status"
              options={listingStatusOptions}
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as SellerListingStatus)
              }
            />
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" loading={isSaving}>
                Save changes
              </Button>
            </div>
          </form>
        )}

        {action.type === "stock" && (
          <form onSubmit={submitStock} className="space-y-4 p-5">
            <TextInput
              label="Available quantity"
              type="number"
              min="0"
              step="1"
              value={stockQuantity}
              onChange={(event) => setStockQuantity(event.target.value)}
              required
            />
            <p className="text-sm text-muted">
              Stock is tracked for this listing. Set it to zero when unavailable.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" loading={isSaving}>
                Save stock
              </Button>
            </div>
          </form>
        )}

        {action.type === "variants" && (
          <form onSubmit={submitVariations} className="space-y-5 p-5">
            {attributesLoading ? (
              <p className="py-6 text-center text-sm text-muted">
                Loading available colors and sizes…
              </p>
            ) : attributesError ? (
              <p role="alert" className="rounded-xl bg-surface p-4 text-sm text-tertiary">
                {attributesError}
              </p>
            ) : getVariationAttributes(attributes).length === 0 ? (
              <p className="rounded-xl bg-surface p-4 text-sm text-muted">
                No active color or size options are configured yet.
              </p>
            ) : (
              getVariationAttributes(attributes).map((attribute) => (
                <fieldset key={attribute.id} className="space-y-3">
                  <legend className="font-medium text-foreground">
                    {attribute.name}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {attribute.values.map((value) => {
                      const checked =
                        selectedValues[attribute.slug]?.includes(value) ?? false;
                      return (
                        <label
                          key={value}
                          className={[
                            "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-sm",
                            checked
                              ? "border-primary bg-primary/10 text-foreground"
                              : "border-border bg-background text-muted",
                          ].join(" ")}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) =>
                              toggleValue(
                                attribute.slug,
                                value,
                                event.target.checked,
                              )
                            }
                            className="accent-primary"
                          />
                          {value}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))
            )}
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                loading={isSaving}
                disabled={
                  attributesLoading ||
                  !!attributesError ||
                  getVariationAttributes(attributes).length === 0
                }
              >
                Save variations
              </Button>
            </div>
          </form>
        )}

        {action.type === "delete" && (
          <div className="space-y-5 p-5">
            <p className="text-sm leading-6 text-muted">
              Delete <span className="font-medium text-foreground">{listing.title}</span>?
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="tertiary"
                loading={isSaving}
                onClick={() => onSubmit({ type: "delete" })}
              >
                Delete item
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
