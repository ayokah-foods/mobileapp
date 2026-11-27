"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, X } from "lucide-react";
import toast from "react-hot-toast";
import { AxiosError } from "axios";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { RadioGroup } from "@/components/common/Radio";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import type { ApiCategory } from "@/services/categories";
import {
  createSellerListing,
  uploadSellerListingImages,
  type GlobalAttribute,
  type ListingPricingModel,
  type ListingSizeUnit,
  type ListingWeightUnit,
} from "@/services/listings";
import type { SellerShopResponse } from "@/services/sellerOnboarding";

interface SellerItemSingleFormProps {
  shop: SellerShopResponse;
  categories: ApiCategory[];
  attributes: GlobalAttribute[];
}

interface SelectedImage {
  file: File;
  previewUrl: string;
}

interface ListingFormValues {
  title: string;
  description: string;
  categoryId: string;
  status: "ACTIVE" | "DRAFT";
  regularPrice: string;
  salesPrice: string;
  stockQuantity: string;
  keywords: string;
  notifyUser: boolean;
  weight: string;
  weightUnit: ListingWeightUnit;
  length: string;
  width: string;
  height: string;
  sizeUnit: ListingSizeUnit;
  attributes: Record<string, string[]>;
  pricingModel: ListingPricingModel;
  deliveryMethod: string;
  estimatedDeliveryTime: string;
  availableDays: string[];
  availableFrom: string;
  availableTo: string;
}

const listingStatusOptions = [
  {
    value: "ACTIVE",
    label: "Publish now",
    description: "Make the item visible in your shop.",
  },
  {
    value: "DRAFT",
    label: "Save as draft",
    description: "Keep it private until you are ready to publish.",
  },
];

const pricingModelOptions = [
  { value: "FIXED", label: "Fixed" },
  { value: "HOURLY", label: "Hourly" },
  { value: "DAILY", label: "Daily" },
  { value: "PER_PROJECT", label: "Per project" },
  { value: "QUOTE_BASED", label: "Quote based" },
];

const weightUnitOptions = [
  { label: "Kilograms (kg)", value: "KG" },
  { label: "Grams (g)", value: "G" },
  { label: "Pounds (lb)", value: "LB" },
  { label: "Ounces (oz)", value: "OZ" },
];

const sizeUnitOptions = [
  { label: "Centimetres (cm)", value: "CM" },
  { label: "Metres (m)", value: "M" },
  { label: "Inches (in)", value: "INCH" },
  { label: "Feet (ft)", value: "FT" },
];

const availableDays = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) =>
          typeof item === "object" &&
          item !== null &&
          "msg" in item &&
          typeof item.msg === "string"
            ? item.msg
            : null,
        )
        .filter((message): message is string => message !== null);
      if (messages.length > 0) return messages.join(" ");
    }
  }
  if (error instanceof Error) return error.message;
  return "The item could not be created. Please try again.";
}

function flattenCategories(
  categories: ApiCategory[],
  parentNames: string[] = [],
): Array<{ label: string; value: string }> {
  return categories.flatMap((category) => {
    const names = [...parentNames, category.name];
    const current = [{ label: names.join(" / "), value: String(category.id) }];
    return current.concat(
      flattenCategories(category.children ?? [], names),
    );
  });
}

function optionalNumber(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export default function SellerItemSingleForm({
  shop,
  categories,
  attributes,
}: SellerItemSingleFormProps) {
  const router = useRouter();
  const categoryOptions = flattenCategories(categories);
  const [values, setValues] = useState<ListingFormValues>(() => ({
    title: "",
    description: "",
    categoryId:
      shop.primary_category_id &&
      categoryOptions.some(
        (category) => category.value === String(shop.primary_category_id),
      )
        ? String(shop.primary_category_id)
        : "",
    status: "ACTIVE",
    regularPrice: "",
    salesPrice: "",
    stockQuantity: "0",
    keywords: "",
    notifyUser: false,
    weight: "",
    weightUnit: "KG",
    length: "",
    width: "",
    height: "",
    sizeUnit: "CM",
    attributes: {},
    pricingModel: "FIXED",
    deliveryMethod: "",
    estimatedDeliveryTime: "",
    availableDays: [],
    availableFrom: "",
    availableTo: "",
  }));
  const [images, setImages] = useState<SelectedImage[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const objectUrls = useRef(new Set<string>());
  const isProduct = shop.shop_type === "product";

  useEffect(
    () => () => {
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current.clear();
    },
    [],
  );

  function updateField<Key extends keyof ListingFormValues>(
    key: Key,
    value: ListingFormValues[Key],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selectedFiles.length === 0) return;

    if (selectedFiles.some((file) => !file.type.startsWith("image/"))) {
      setImageError("Choose image files only.");
      return;
    }
    if (images.length + selectedFiles.length > 7) {
      setImageError("A listing can have no more than 7 images.");
      return;
    }

    const selectedImages = selectedFiles.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      objectUrls.current.add(previewUrl);
      return { file, previewUrl };
    });
    setImages((current) => [...current, ...selectedImages]);
    setImageError(null);
    setSubmitError(null);
  }

  function removeImage(previewUrl: string) {
    URL.revokeObjectURL(previewUrl);
    objectUrls.current.delete(previewUrl);
    setImageError(null);
    setImages((current) =>
      current.filter((image) => image.previewUrl !== previewUrl),
    );
  }

  function toggleAttributeValue(
    slug: string,
    option: string,
    checked: boolean,
  ) {
    setValues((current) => {
      const currentOptions = current.attributes[slug] ?? [];
      const nextOptions = checked
        ? [...new Set([...currentOptions, option])]
        : currentOptions.filter((value) => value !== option);
      return {
        ...current,
        attributes: { ...current.attributes, [slug]: nextOptions },
      };
    });
  }

  function toggleAvailableDay(day: string, checked: boolean) {
    setValues((current) => ({
      ...current,
      availableDays: checked
        ? [...new Set([...current.availableDays, day])]
        : current.availableDays.filter((selectedDay) => selectedDay !== day),
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    if (images.length < 2 || images.length > 7) {
      const message = "Add between 2 and 7 images before creating the item.";
      setImageError(message);
      setSubmitError(message);
      return;
    }
    if (!values.title.trim() || values.title.trim().length > 255) {
      setSubmitError("Enter an item name with 1 to 255 characters.");
      return;
    }

    const regularPrice = Number(values.regularPrice);
    const salesPrice = values.salesPrice.trim()
      ? Number(values.salesPrice)
      : null;
    if (!Number.isFinite(regularPrice) || regularPrice <= 0) {
      setSubmitError("Enter a regular price greater than zero.");
      return;
    }
    if (salesPrice !== null && (!Number.isFinite(salesPrice) || salesPrice <= 0)) {
      setSubmitError("Enter a sale price greater than zero or leave it blank.");
      return;
    }
    if (salesPrice !== null && salesPrice > regularPrice) {
      setSubmitError("Sale price cannot be higher than the regular price.");
      return;
    }
    if (
      !isProduct &&
      (!!values.availableFrom !== !!values.availableTo ||
        (values.availableFrom &&
          values.availableTo &&
          values.availableFrom >= values.availableTo))
    ) {
      setSubmitError("Enter a valid availability time range.");
      return;
    }

    const stockQuantity = isProduct ? Number(values.stockQuantity) : 0;
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      setSubmitError("Stock quantity must be a whole number of zero or more.");
      return;
    }
    if (
      isProduct &&
      [values.weight, values.length, values.width, values.height].some(
        (value) => {
          if (!value.trim()) return false;
          const number = Number(value);
          return !Number.isFinite(number) || number < 0;
        },
      )
    ) {
      setSubmitError("Shipping measurements must be zero or a positive number.");
      return;
    }

    setIsSubmitting(true);
    try {
      const uploadedImages = await uploadSellerListingImages(
        images.map((image) => image.file),
      );
      const selectedAttributes = Object.fromEntries(
        Object.entries(values.attributes).filter(([, selected]) => selected.length > 0),
      );
      const keywords = [
        ...new Set(
          values.keywords
            .split(",")
            .map((keyword) => keyword.trim())
            .filter(Boolean),
        ),
      ];

      await createSellerListing({
        category_id: values.categoryId ? Number(values.categoryId) : null,
        title: values.title.trim(),
        description: values.description.trim() || null,
        type: shop.shop_type,
        status: values.status,
        regular_price: regularPrice,
        sales_price: salesPrice,
        stock_quantity: stockQuantity,
        images: uploadedImages,
        keywords: keywords.length > 0 ? keywords : null,
        notify_user: values.notifyUser,
        pricing_model: isProduct ? null : values.pricingModel,
        delivery_method:
          !isProduct && values.deliveryMethod.trim()
            ? values.deliveryMethod.trim()
            : null,
        estimated_delivery_time:
          !isProduct && values.estimatedDeliveryTime.trim()
            ? values.estimatedDeliveryTime.trim()
            : null,
        available_days:
          !isProduct && values.availableDays.length > 0
            ? values.availableDays
            : null,
        available_from:
          !isProduct && values.availableFrom
            ? `${values.availableFrom}:00`
            : null,
        available_to:
          !isProduct && values.availableTo
            ? `${values.availableTo}:00`
            : null,
        weight: isProduct ? optionalNumber(values.weight) : null,
        weight_unit: isProduct ? values.weightUnit : null,
        length: isProduct ? optionalNumber(values.length) : null,
        width: isProduct ? optionalNumber(values.width) : null,
        height: isProduct ? optionalNumber(values.height) : null,
        size_unit: isProduct ? values.sizeUnit : null,
        attributes:
          isProduct && Object.keys(selectedAttributes).length > 0
            ? selectedAttributes
            : null,
      });

      toast.success("Item created.");
      router.replace("/seller/items");
    } catch (error) {
      const message = getErrorMessage(error);
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const variationAttributes = attributes.filter(
    (attribute) =>
      attribute.is_active &&
      (attribute.slug === "color" || attribute.name.toLowerCase().includes("size")),
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-border bg-background p-5 sm:p-7"
    >
      {submitError && (
        <p
          role="alert"
          className="rounded-xl border border-tertiary/30 bg-background p-4 text-sm text-tertiary"
        >
          {submitError}
        </p>
      )}

      <section className="space-y-4">
        <div>
          <h2 className="font-semibold text-foreground">Item details</h2>
          <p className="mt-1 text-sm text-muted">
            Prices use your shop wallet currency.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput
            label="Item name"
            value={values.title}
            onChange={(event) => updateField("title", event.target.value)}
            maxLength={255}
            required
            disabled={isSubmitting}
          />
          <SelectDropdown
            label="Category"
            options={categoryOptions}
            value={values.categoryId}
            onChange={(event) => updateField("categoryId", event.target.value)}
            placeholder={
              categoryOptions.length > 0 ? "Choose a category (optional)" : "No active categories"
            }
            helperText="You can leave this blank and choose a category later."
            disabled={isSubmitting || categoryOptions.length === 0}
          />
        </div>
        <TextArea
          label="Description"
          value={values.description}
          onChange={(event) => updateField("description", event.target.value)}
          rows={5}
          helperText="Explain what buyers should know about this item."
          disabled={isSubmitting}
        />
      </section>

      <section className="space-y-4 border-t border-border pt-6">
        <h2 className="font-semibold text-foreground">Pricing and availability</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput
            label="Regular price"
            type="number"
            min="0.01"
            step="0.01"
            value={values.regularPrice}
            onChange={(event) => updateField("regularPrice", event.target.value)}
            required
            disabled={isSubmitting}
          />
          <TextInput
            label="Sale price"
            type="number"
            min="0.01"
            step="0.01"
            value={values.salesPrice}
            onChange={(event) => updateField("salesPrice", event.target.value)}
            helperText="Optional. Must not exceed the regular price."
            disabled={isSubmitting}
          />
          {isProduct ? (
            <TextInput
              label="Stock quantity"
              type="number"
              min="0"
              step="1"
              value={values.stockQuantity}
              onChange={(event) => updateField("stockQuantity", event.target.value)}
              required
              disabled={isSubmitting}
            />
          ) : (
            <div className="md:col-span-2">
              <RadioGroup
                name="service-pricing-model"
                label="Service pricing model"
                value={values.pricingModel}
                onChange={(value) =>
                  updateField("pricingModel", value as ListingPricingModel)
                }
                options={pricingModelOptions}
                className="grid gap-x-6 sm:grid-cols-2"
              />
            </div>
          )}
        </div>

        {!isProduct && (
          <div className="grid gap-4 md:grid-cols-2">
            <TextInput
              label="Delivery method"
              value={values.deliveryMethod}
              onChange={(event) => updateField("deliveryMethod", event.target.value)}
              maxLength={100}
              placeholder="Remote, on-site, in-store…"
              disabled={isSubmitting}
            />
            <TextInput
              label="Estimated delivery time"
              value={values.estimatedDeliveryTime}
              onChange={(event) =>
                updateField("estimatedDeliveryTime", event.target.value)
              }
              maxLength={100}
              placeholder="e.g. 1 hour, 2–3 business days"
              disabled={isSubmitting}
            />
          </div>
        )}

        <RadioGroup
          name="listing-status"
          label="Listing status"
          value={values.status}
          onChange={(value) => updateField("status", value as "ACTIVE" | "DRAFT")}
          options={listingStatusOptions}
          className="grid gap-x-6 sm:grid-cols-2"
        />
      </section>

      {isProduct ? (
        <>
          <section className="space-y-4 border-t border-border pt-6">
            <div>
              <h2 className="font-semibold text-foreground">Shipping details</h2>
              <p className="mt-1 text-sm text-muted">
                These details are optional and can help with fulfilment.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <TextInput
                label="Weight"
                type="number"
                min="0"
                step="0.01"
                value={values.weight}
                onChange={(event) => updateField("weight", event.target.value)}
                disabled={isSubmitting}
              />
              <SelectDropdown
                label="Weight unit"
                options={weightUnitOptions}
                value={values.weightUnit}
                onChange={(event) =>
                  updateField("weightUnit", event.target.value as ListingWeightUnit)
                }
                disabled={isSubmitting}
              />
              <TextInput
                label="Length"
                type="number"
                min="0"
                step="0.01"
                value={values.length}
                onChange={(event) => updateField("length", event.target.value)}
                disabled={isSubmitting}
              />
              <TextInput
                label="Width"
                type="number"
                min="0"
                step="0.01"
                value={values.width}
                onChange={(event) => updateField("width", event.target.value)}
                disabled={isSubmitting}
              />
              <TextInput
                label="Height"
                type="number"
                min="0"
                step="0.01"
                value={values.height}
                onChange={(event) => updateField("height", event.target.value)}
                disabled={isSubmitting}
              />
              <SelectDropdown
                label="Dimension unit"
                options={sizeUnitOptions}
                value={values.sizeUnit}
                onChange={(event) =>
                  updateField("sizeUnit", event.target.value as ListingSizeUnit)
                }
                disabled={isSubmitting}
              />
            </div>
          </section>

          <section className="space-y-4 border-t border-border pt-6">
            <div>
              <h2 className="font-semibold text-foreground">Colors and sizes</h2>
              <p className="mt-1 text-sm text-muted">
                Choose from the options configured for the marketplace.
              </p>
            </div>
            {variationAttributes.length === 0 ? (
              <p className="rounded-xl bg-surface p-4 text-sm text-muted">
                No active color or size options are available.
              </p>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {variationAttributes.map((attribute) => (
                  <fieldset key={attribute.id} className="space-y-2">
                    <legend className="text-sm font-medium text-foreground">
                      {attribute.name}
                    </legend>
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {attribute.values.map((option) => (
                        <Checkbox
                          key={option}
                          label={option}
                          checked={
                            values.attributes[attribute.slug]?.includes(option) ??
                            false
                          }
                          onChange={(event) =>
                            toggleAttributeValue(
                              attribute.slug,
                              option,
                              event.target.checked,
                            )
                          }
                          disabled={isSubmitting}
                        />
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="space-y-4 border-t border-border pt-6">
          <div>
            <h2 className="font-semibold text-foreground">Availability</h2>
            <p className="mt-1 text-sm text-muted">
              Select the days and optional hours when this service is available.
            </p>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">
              Available days
            </legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {availableDays.map((day) => (
                <Checkbox
                  key={day}
                  label={day.charAt(0) + day.slice(1).toLowerCase()}
                  checked={values.availableDays.includes(day)}
                  onChange={(event) =>
                    toggleAvailableDay(day, event.target.checked)
                  }
                  disabled={isSubmitting}
                />
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Available from"
              type="time"
              value={values.availableFrom}
              onChange={(event) => updateField("availableFrom", event.target.value)}
              disabled={isSubmitting}
            />
            <TextInput
              label="Available until"
              type="time"
              value={values.availableTo}
              onChange={(event) => updateField("availableTo", event.target.value)}
              disabled={isSubmitting}
            />
          </div>
        </section>
      )}

      <section className="space-y-4 border-t border-border pt-6">
        <div>
          <h2 className="font-semibold text-foreground">Listing images</h2>
          <p className="mt-1 text-sm text-muted">
            Add 2–7 images. The first image will be the main image.
          </p>
        </div>
        <TextInput
          label="Choose images"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          onChange={handleImageSelection}
          disabled={isSubmitting || images.length >= 7}
          helperText={`${images.length} of 7 images selected`}
        />
        {imageError && (
          <p role="alert" className="text-sm text-tertiary">{imageError}</p>
        )}
        {images.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((image, index) => (
              <div
                key={image.previewUrl}
                className="relative aspect-square overflow-hidden rounded-xl border border-border bg-surface"
              >
                <Image
                  src={image.previewUrl}
                  alt={`Item image ${index + 1}`}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover"
                />
                {index === 0 && (
                  <span className="absolute bottom-2 left-2 rounded-md bg-background/90 px-2 py-1 text-xs font-medium text-foreground">
                    Main image
                  </span>
                )}
                <button
                  type="button"
                  aria-label={`Remove image ${index + 1}`}
                  disabled={isSubmitting}
                  onClick={() => removeImage(image.previewUrl)}
                  className="absolute right-2 top-2 rounded-full bg-background/90 p-1.5 text-foreground shadow-sm disabled:opacity-50"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
        {images.length < 2 && (
          <p className="flex items-center gap-2 text-xs text-muted">
            <ImagePlus size={15} aria-hidden="true" />
            At least 2 images are required by the listing API.
          </p>
        )}
      </section>

      <section className="space-y-4 border-t border-border pt-6">
        <TextInput
          label="Keywords"
          value={values.keywords}
          onChange={(event) => updateField("keywords", event.target.value)}
          placeholder="e.g. handmade, cotton, summer"
          helperText="Separate keywords with commas."
          disabled={isSubmitting}
        />
        <Checkbox
          label="Notify interested buyers"
          description="Allow the marketplace to notify interested buyers about this listing."
          checked={values.notifyUser}
          onChange={(event) => updateField("notifyUser", event.target.checked)}
          disabled={isSubmitting}
        />
      </section>

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={() => router.back()}
        >
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
          {values.status === "DRAFT" ? "Save draft" : "Create item"}
        </Button>
      </div>
    </form>
  );
}
