"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { AxiosError } from "axios";
import Image from "next/image";
import { KeywordIdeas } from "./KeywordIdeas";
import {
  Check,
  ImagePlus,
  Link2,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { InputGroup } from "@/components/common/InputGroup";
import RichTextEditor from "@/components/common/RichTextEditor";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { EstimatedDeliveryTimeSelect } from "@/components/common/EstimatedDeliveryTimeSelect";
import { TextInput } from "@/components/common/TextInput";
import { YouTubeVideo } from "@/components/common/YouTubeVideo";
import SellerMediaUploadProgress from "@/components/seller/SellerMediaUploadProgress";
import type { MediaUploadProgress } from "@/services/cloudinaryUploads";
import { youtubeVideoId } from "@/lib/youtube";
import {
  formatPriceDraft,
  mergeKeywords,
  normalizePriceDraft,
} from "@/lib/listingInput";
import { fetchCategories, type ApiCategory } from "@/services/categories";
import {
  fetchSellerListingStockMovements,
  generateSellerListingCopy,
  type GlobalAttribute,
  type InventoryMovement,
  type ListingImage,
  type ListingPricingModel,
  type ListingSizeUnit,
  type ListingVariantPrice,
  type ListingWeightUnit,
  previewSellerPrices,
  type SellerPricePreview,
  type SellerListingDetailsPatch,
  type SellerListingStatus,
} from "@/services/listings";
import type { SellerItemAction } from "./SellerItemsTable";

export type SellerItemActionSubmission =
  | {
      type: "edit";
      payload: SellerListingDetailsPatch;
    }
  | {
      type: "media";
      images: Array<{ image: ListingImage; file?: File }>;
      videoFile: File | null;
      videoUrl: string | null;
      videoPublicId: string | null;
    }
  | { type: "stock"; adjustment: number; note: string | null }
  | {
      type: "variants";
      attributes: Record<string, unknown>;
      variant_prices: ListingVariantPrice[];
    }
  | { type: "delete" };

interface SellerItemActionDialogProps {
  action: SellerItemAction;
  attributes: GlobalAttribute[] | null;
  attributesLoading: boolean;
  attributesError: string | null;
  isSaving: boolean;
  uploadProgress: MediaUploadProgress | null;
  googleSaving: boolean;
  onClose: () => void;
  onSubmit: (submission: SellerItemActionSubmission) => void;
  onGoogleToggle: (listingId: number, enabled: boolean) => Promise<void>;
}

const listingStatusOptions = [
  { label: "Active", value: "ACTIVE" },
  { label: "Draft", value: "DRAFT" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Archived", value: "ARCHIVED" },
];

const pricingModelOptions = [
  { label: "Choose a pricing model", value: "" },
  { label: "Fixed price", value: "FIXED" },
  { label: "Hourly", value: "HOURLY" },
  { label: "Daily", value: "DAILY" },
  { label: "Per project", value: "PER_PROJECT" },
  { label: "Quote based", value: "QUOTE_BASED" },
];

const weightUnitOptions = [
  { label: "kg", value: "KG" },
  { label: "g", value: "G" },
  { label: "lb", value: "LB" },
  { label: "oz", value: "OZ" },
];

const sizeUnitOptions = [
  { label: "cm", value: "CM" },
  { label: "m", value: "M" },
  { label: "inches", value: "INCH" },
  { label: "feet", value: "FT" },
];

const availableDayOptions = [
  ["MONDAY", "Monday"],
  ["TUESDAY", "Tuesday"],
  ["WEDNESDAY", "Wednesday"],
  ["THURSDAY", "Thursday"],
  ["FRIDAY", "Friday"],
  ["SATURDAY", "Saturday"],
  ["SUNDAY", "Sunday"],
] as const;

const maxListingImages = 7;
const maxListingVideoSize = 50 * 1024 * 1024;
const maxVariantCombinations = 100;

function getAiGenerationError(error: unknown): string {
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
  return "Could not generate AI content. Please try again.";
}

function plainTextToRichText(value: string): string {
  return value
    .trim()
    .split(/\n{2,}/)
    .map(
      (paragraph) =>
        `<p>${paragraph
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/\n/g, "<br>")}</p>`,
    )
    .join("");
}

interface DraftImage {
  key: string;
  url: string;
  public_id: string | null;
  is_primary: boolean;
  file?: File;
}

function findRootCategorySlugForChild(
  categories: ApiCategory[],
  categoryId: number | null,
  rootSlug?: string,
): string | null {
  if (categoryId === null) return null;
  for (const category of categories) {
    const currentRootSlug = rootSlug ?? category.slug;
    if (
      category.children?.some(
        (child) => String(child.id) === String(categoryId),
      )
    ) {
      return currentRootSlug;
    }
    const nestedMatch = findRootCategorySlugForChild(
      category.children ?? [],
      categoryId,
      currentRootSlug,
    );
    if (nestedMatch) return nestedMatch;
  }
  return null;
}

function getDraftImages(images: ListingImage[]): DraftImage[] {
  const hasPrimaryImage = images.some((image) => image.is_primary);
  return images.map((image, index) => ({
    key: `existing-${index}-${image.public_id ?? image.url}`,
    url: image.url,
    public_id: image.public_id ?? null,
    is_primary: hasPrimaryImage ? Boolean(image.is_primary) : index === 0,
  }));
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

function getInitialSelections(
  attributes: Record<string, unknown> | null,
): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(attributes ?? {}).filter(([, values]) =>
      isStringArray(values),
    ),
  ) as Record<string, string[]>;
}

function getVariationAttributes(
  attributes: GlobalAttribute[] | null,
  listingType: "product" | "service",
) {
  return (attributes ?? []).filter(
    (attribute) =>
      attribute.is_active &&
      (!attribute.listing_type ||
        attribute.listing_type === "both" ||
        attribute.listing_type === listingType),
  );
}

function getVariantKey(attributes: Record<string, string>): string {
  return JSON.stringify(
    Object.fromEntries(
      Object.entries(attributes).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
    ),
  );
}

function getVariantCombinations(
  selectedValues: Record<string, string[]>,
  attributes: GlobalAttribute[],
): Array<Record<string, string>> {
  let combinations: Array<Record<string, string>> = [{}];
  for (const attribute of attributes) {
    const values = selectedValues[attribute.slug] ?? [];
    if (values.length === 0) continue;
    combinations = combinations.flatMap((combination) =>
      values.map((value) => ({ ...combination, [attribute.slug]: value })),
    );
  }
  return combinations.filter(
    (combination) => Object.keys(combination).length > 0,
  );
}

function getInitialVariantPriceDrafts(
  variantPrices: ListingVariantPrice[] | null,
): Record<string, string> {
  return Object.fromEntries(
    (variantPrices ?? []).map((variantPrice) => [
      getVariantKey(variantPrice.attributes),
      String(variantPrice.price),
    ]),
  );
}

export default function SellerItemActionDialog({
  action,
  attributes,
  attributesLoading,
  attributesError,
  isSaving,
  uploadProgress,
  googleSaving,
  onClose,
  onSubmit,
  onGoogleToggle,
}: SellerItemActionDialogProps) {
  const [googleEnabled, setGoogleEnabled] = useState(
    action.listing.google_enabled,
  );
  const [title, setTitle] = useState(action.listing.title);
  const [regularPrice, setRegularPrice] = useState(
    formatPriceDraft(String(action.listing.regular_price)),
  );
  const [salesPrice, setSalesPrice] = useState(
    action.listing.sales_price === null
      ? ""
      : formatPriceDraft(String(action.listing.sales_price)),
  );
  const [pricePreview, setPricePreview] = useState<{
    key: string;
    data: SellerPricePreview | null;
    error: string | null;
  } | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [status, setStatus] = useState<SellerListingStatus>(
    action.listing.status,
  );
  const [stockAdjustment, setStockAdjustment] = useState("");
  const [stockNote, setStockNote] = useState("");
  const [stockError, setStockError] = useState<string | null>(null);
  const [stockMovements, setStockMovements] = useState<InventoryMovement[]>([]);
  const [stockHistoryLoading, setStockHistoryLoading] = useState(
    action.type === "stock",
  );
  const [stockHistoryError, setStockHistoryError] = useState<string | null>(
    null,
  );
  const [selectedValues, setSelectedValues] = useState<
    Record<string, string[]>
  >(() => getInitialSelections(action.listing.attributes));
  const [variantPriceDrafts, setVariantPriceDrafts] = useState<
    Record<string, string>
  >(() => getInitialVariantPriceDrafts(action.listing.variant_prices));
  const [variantError, setVariantError] = useState<string | null>(null);
  const [description, setDescription] = useState(
    action.listing.description ?? "",
  );
  const [isGeneratingAiContent, setIsGeneratingAiContent] = useState(false);
  const [descriptionGenerationError, setDescriptionGenerationError] = useState<
    string | null
  >(null);
  const [confirmDescriptionReplacement, setConfirmDescriptionReplacement] =
    useState(false);
  const [categoryId, setCategoryId] = useState(
    action.listing.category_id === null
      ? ""
      : String(action.listing.category_id),
  );
  const [mainCategories, setMainCategories] = useState<ApiCategory[]>([]);
  const [mainCategorySlug, setMainCategorySlug] = useState("");
  const [categoriesLoading, setCategoriesLoading] = useState(
    action.type === "edit",
  );
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [keywords, setKeywords] = useState(action.listing.keywords ?? []);
  const [keywordDraft, setKeywordDraft] = useState("");
  const [notifyUser, setNotifyUser] = useState(action.listing.notify_user);
  const [pricingModel, setPricingModel] = useState<ListingPricingModel | "">(
    action.listing.pricing_model ?? "",
  );
  const [deliveryMethod, setDeliveryMethod] = useState(
    action.listing.delivery_method ?? "",
  );
  const [estimatedDeliveryTime, setEstimatedDeliveryTime] = useState(
    action.listing.estimated_delivery_time ?? "",
  );
  const [availableDays, setAvailableDays] = useState(
    action.listing.available_days ?? [],
  );
  const [availableFrom, setAvailableFrom] = useState(
    action.listing.available_from?.slice(0, 5) ?? "",
  );
  const [availableTo, setAvailableTo] = useState(
    action.listing.available_to?.slice(0, 5) ?? "",
  );
  const [weight, setWeight] = useState(
    action.listing.weight === null ? "" : String(action.listing.weight),
  );
  const [weightUnit, setWeightUnit] = useState<ListingWeightUnit>(
    action.listing.weight_unit ?? "KG",
  );
  const [length, setLength] = useState(
    action.listing.length === null ? "" : String(action.listing.length),
  );
  const [width, setWidth] = useState(
    action.listing.width === null ? "" : String(action.listing.width),
  );
  const [height, setHeight] = useState(
    action.listing.height === null ? "" : String(action.listing.height),
  );
  const [sizeUnit, setSizeUnit] = useState<ListingSizeUnit>(
    action.listing.size_unit ?? "CM",
  );
  const [images, setImages] = useState<DraftImage[]>(() =>
    getDraftImages(action.listing.images ?? []),
  );
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState(action.listing.video_url ?? "");
  const youtubePreviewId = youtubeVideoId(videoUrl);
  const [videoPublicId, setVideoPublicId] = useState(
    action.listing.video_public_id ?? null,
  );
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const objectUrls = useRef(new Set<string>());
  const previewRegularPrice =
    regularPrice && Number(regularPrice) > 0 ? regularPrice : null;
  const previewSalesPrice =
    salesPrice && Number(salesPrice) > 0 ? salesPrice : null;
  const pricePreviewKey = JSON.stringify([
    previewRegularPrice,
    previewSalesPrice,
  ]);

  useEffect(() => {
    if (
      action.type !== "edit" ||
      (!previewRegularPrice && !previewSalesPrice)
    ) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void previewSellerPrices(
        {
          regular_price: previewRegularPrice,
          sales_price: previewSalesPrice,
        },
        controller.signal,
      )
        .then((data) => {
          if (!controller.signal.aborted) {
            setPricePreview({ key: pricePreviewKey, data, error: null });
          }
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            setPricePreview({
              key: pricePreviewKey,
              data: null,
              error:
                error instanceof Error
                  ? error.message
                  : "Please try again.",
            });
          }
        });
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    action.type,
    previewRegularPrice,
    previewSalesPrice,
    pricePreviewKey,
  ]);

  function localPriceHelper(
    value: string | null,
    field: "regular_price" | "sales_price",
  ) {
    if (!value) return null;
    if (!pricePreview || pricePreview.key !== pricePreviewKey) {
      return "Calculating local price...";
    }
    if (pricePreview.error || !pricePreview.data) {
      return `Local price unavailable: ${pricePreview.error ?? "Please try again."}`;
    }
    const amount = pricePreview.data[field];
    if (amount === null) return null;
    return `Approx. ${new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: pricePreview.data.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSaving) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  useEffect(() => {
    if (action.type !== "edit") return;
    const controller = new AbortController();
    void fetchCategories(
      { type: action.listing.type, only_active: true },
      controller.signal,
    )
      .then((categories) => {
        setMainCategories(
          categories.filter(
            (category) =>
              category.parent_id === null || category.parent_id === undefined,
          ),
        );
        setMainCategorySlug(
          findRootCategorySlugForChild(
            categories,
            action.listing.category_id,
          ) ?? "",
        );
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setCategoriesError(
            error instanceof Error
              ? error.message
              : "Could not load categories.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoriesLoading(false);
      });

    return () => controller.abort();
  }, [action]);

  useEffect(() => {
    if (action.type !== "stock") return;
    const controller = new AbortController();
    void fetchSellerListingStockMovements(action.listing.id, controller.signal)
      .then(setStockMovements)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setStockHistoryError(
            error instanceof Error
              ? error.message
              : "Could not load stock history.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setStockHistoryLoading(false);
      });

    return () => controller.abort();
  }, [action]);

  useEffect(
    () => () => {
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current.clear();
    },
    [],
  );

  const titleByAction = {
    edit: "Update item",
    media: "Manage item media",
    stock: "Update stock",
    variants: "Manage variations",
    delete: "Delete item",
  } satisfies Record<SellerItemAction["type"], string>;

  function addKeywordTokens(keywordsToAdd: string[]) {
    setKeywords((current) => mergeKeywords(current, keywordsToAdd));
  }

  function handleKeywordDraftChange(draft: string) {
    const parts = draft.split(",");
    if (parts.length > 1) addKeywordTokens(parts.slice(0, -1));
    setKeywordDraft(parts[parts.length - 1] ?? "");
  }

  function handleKeywordKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addKeywordTokens([keywordDraft]);
      setKeywordDraft("");
    } else if (
      event.key === "Backspace" &&
      !keywordDraft &&
      keywords.length > 0
    ) {
      setKeywords((current) => current.slice(0, -1));
    }
  }

  function removeKeyword(keywordToRemove: string) {
    setKeywords((current) =>
      current.filter((keyword) => keyword !== keywordToRemove),
    );
  }

  function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextRegularPrice = Number(regularPrice);
    const nextSalesPrice = salesPrice.trim() ? Number(salesPrice) : null;
    if (!Number.isFinite(nextRegularPrice) || nextRegularPrice <= 0) {
      setEditError("Enter a regular price greater than zero.");
      return;
    }
    if (
      nextSalesPrice !== null &&
      (!Number.isFinite(nextSalesPrice) || nextSalesPrice <= 0)
    ) {
      setEditError("Enter a sale price greater than zero or leave it blank.");
      return;
    }
    if (nextSalesPrice !== null && nextSalesPrice > nextRegularPrice) {
      setEditError("Sale price cannot be higher than the regular price.");
      return;
    }

    setEditError(null);
    const listing = action.listing;
    const payload: SellerListingDetailsPatch = {
      title: title.trim(),
      description: description.trim() || null,
      regular_price: nextRegularPrice,
      sales_price: nextSalesPrice,
      status,
      keywords: mergeKeywords(keywords, [keywordDraft]),
      notify_user: notifyUser,
      pricing_model: listing.type === "service" ? pricingModel || null : null,
      delivery_method:
        listing.type === "service" ? deliveryMethod.trim() || null : null,
      estimated_delivery_time:
        listing.type === "service"
          ? estimatedDeliveryTime.trim() || null
          : null,
      available_days: listing.type === "service" ? availableDays : null,
      available_from:
        listing.type === "service" && availableFrom ? availableFrom : null,
      available_to:
        listing.type === "service" && availableTo ? availableTo : null,
      weight: listing.type === "product" && weight ? Number(weight) : null,
      weight_unit: listing.type === "product" ? weightUnit : null,
      length: listing.type === "product" && length ? Number(length) : null,
      width: listing.type === "product" && width ? Number(width) : null,
      height: listing.type === "product" && height ? Number(height) : null,
      size_unit: listing.type === "product" ? sizeUnit : null,
    };
    const currentCategoryId =
      listing.category_id === null ? "" : String(listing.category_id);
    if (categoryId !== currentCategoryId) {
      payload.category_id = categoryId ? Number(categoryId) : null;
    }

    onSubmit({
      type: "edit",
      payload,
    });
  }

  function addImageFiles(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selectedFiles.length === 0) return;

    const availableSlots = maxListingImages - images.length;
    if (selectedFiles.length > availableSlots) {
      setMediaError(`A listing can have up to ${maxListingImages} images.`);
    } else {
      setMediaError(null);
    }

    const filesToAdd = selectedFiles
      .filter((file) => file.type.startsWith("image/"))
      .slice(0, Math.max(0, availableSlots));
    if (
      filesToAdd.length !== selectedFiles.length &&
      availableSlots >= selectedFiles.length
    ) {
      setMediaError("Choose image files only.");
    }

    const drafts = filesToAdd.map((file, index) => {
      const url = URL.createObjectURL(file);
      objectUrls.current.add(url);
      return {
        key: `new-${Date.now()}-${index}`,
        url,
        public_id: null,
        is_primary: images.length === 0 && index === 0,
        file,
      };
    });
    setImages((current) => [...current, ...drafts]);
  }

  function removeImage(imageKey: string) {
    const removed = images.find((image) => image.key === imageKey);
    if (removed?.file) {
      URL.revokeObjectURL(removed.url);
      objectUrls.current.delete(removed.url);
    }
    setImages((current) => {
      const remaining = current.filter((image) => image.key !== imageKey);
      return remaining.some((image) => image.is_primary) ||
        remaining.length === 0
        ? remaining
        : remaining.map((image, index) => ({
            ...image,
            is_primary: index === 0,
          }));
    });
  }

  function setPrimaryImage(imageKey: string) {
    setImages((current) =>
      current.map((image) => ({
        ...image,
        is_primary: image.key === imageKey,
      })),
    );
  }

  function releaseVideoPreview() {
    if (!videoPreviewUrl) return;
    URL.revokeObjectURL(videoPreviewUrl);
    objectUrls.current.delete(videoPreviewUrl);
    setVideoPreviewUrl(null);
  }

  function chooseVideoFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setMediaError("Choose a valid video file.");
      return;
    }
    if (file.size === 0 || file.size > maxListingVideoSize) {
      setMediaError(
        "Video files must be 50 MB or smaller. Use a link for larger videos.",
      );
      return;
    }

    releaseVideoPreview();
    const previewUrl = URL.createObjectURL(file);
    objectUrls.current.add(previewUrl);
    setVideoFile(file);
    setVideoUrl("");
    setVideoPublicId(null);
    setVideoPreviewUrl(previewUrl);
    setMediaError(null);
  }

  function clearVideo() {
    releaseVideoPreview();
    setVideoFile(null);
    setVideoUrl("");
    setVideoPublicId(null);
    setMediaError(null);
  }

  function submitMedia(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const primaryCount = images.filter((image) => image.is_primary).length;
    if (images.length < 2 || images.length > maxListingImages) {
      setMediaError("Keep between 2 and 7 images on the listing.");
      return;
    }
    if (primaryCount !== 1) {
      setMediaError("Choose exactly one primary image.");
      return;
    }
    if (
      videoUrl &&
      !videoPublicId &&
      videoUrl.trim() !== listing.video_url &&
      !youtubeVideoId(videoUrl)
    ) {
      setMediaError("Enter a valid YouTube video link.");
      return;
    }
    setMediaError(null);
    onSubmit({
      type: "media",
      images: images.map((draft) => ({
        image: {
          url: draft.url,
          public_id: draft.public_id,
          is_primary: draft.is_primary,
        },
        ...(draft.file ? { file: draft.file } : {}),
      })),
      videoFile,
      videoUrl: videoUrl.trim() || null,
      videoPublicId,
    });
  }

  function toggleAvailableDay(day: string, checked: boolean) {
    setAvailableDays((current) =>
      checked
        ? [...new Set([...current, day])]
        : current.filter((currentDay) => currentDay !== day),
    );
  }

  function submitStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const adjustment = Number(stockAdjustment);
    if (
      !stockAdjustment.trim() ||
      !Number.isInteger(adjustment) ||
      adjustment === 0
    ) {
      setStockError("Enter a non-zero whole number of units to add or remove.");
      return;
    }
    if (action.listing.stock_quantity + adjustment < 0) {
      setStockError("The adjustment cannot reduce stock below zero.");
      return;
    }
    setStockError(null);
    onSubmit({
      type: "stock",
      adjustment,
      note: stockNote.trim() || null,
    });
  }

  function submitVariations(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const availableAttributes = getVariationAttributes(
      attributes,
      action.listing.type,
    );
    const managedSlugs = new Set(
      availableAttributes.map((attribute) => attribute.slug),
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
    const combinations = getVariantCombinations(selected, availableAttributes);
    if (combinations.length > maxVariantCombinations) {
      setVariantError(
        `Choose fewer options to manage prices for no more than ${maxVariantCombinations} combinations.`,
      );
      return;
    }
    const variantPrices: ListingVariantPrice[] = [];
    for (const combination of combinations) {
      const draft = variantPriceDrafts[getVariantKey(combination)]?.trim();
      if (!draft) continue;
      const price = Number(draft);
      if (
        !Number.isFinite(price) ||
        price <= 0 ||
        !/^\d+(\.\d{1,2})?$/.test(draft)
      ) {
        setVariantError(
          "Variant prices must be greater than zero with up to 2 decimals.",
        );
        return;
      }
      variantPrices.push({ attributes: combination, price });
    }
    setVariantError(null);
    onSubmit({
      type: "variants",
      attributes: { ...preservedAttributes, ...selected },
      variant_prices: variantPrices,
    });
  }

  function toggleValue(slug: string, value: string, checked: boolean) {
    setVariantError(null);
    setSelectedValues((current) => {
      const currentValues = current[slug] ?? [];
      const nextValues = checked
        ? [...new Set([...currentValues, value])]
        : currentValues.filter((currentValue) => currentValue !== value);
      return { ...current, [slug]: nextValues };
    });
  }

  const listing = action.listing;
  const availableVariationAttributes = getVariationAttributes(
    attributes,
    listing.type,
  );
  const selectedVariantCombinations = getVariantCombinations(
    selectedValues,
    availableVariationAttributes,
  );
  const tooManyVariantCombinations =
    selectedVariantCombinations.length > maxVariantCombinations;
  const selectedMainCategory = mainCategories.find(
    (category) => category.slug === mainCategorySlug,
  );
  const mainCategoryOptions = mainCategories.map((category) => ({
    label: category.name,
    value: category.slug,
  }));
  const childCategoryOptions = (selectedMainCategory?.children ?? [])
    .filter(
      (category) =>
        !category.type || category.type.toLowerCase() === listing.type,
    )
    .map((category) => ({
      label: category.name,
      value: String(category.id),
    }));
  if (
    listing.category_id !== null &&
    categoryId === String(listing.category_id) &&
    listing.category &&
    !childCategoryOptions.some(
      (option) => option.value === String(listing.category_id),
    )
  ) {
    childCategoryOptions.push({
      label: listing.category.name,
      value: String(listing.category_id),
    });
  }
  const selectedChildCategory = childCategoryOptions.find(
    (option) => option.value === categoryId,
  );
  const canGenerateAiContent =
    title.trim().length >= 3 &&
    title.trim().length <= 255 &&
    !!selectedMainCategory &&
    !!selectedChildCategory &&
    !categoriesLoading &&
    !isSaving &&
    !isGeneratingAiContent;
  const hasExistingAiContent =
    description.replace(/<[^>]*>/g, "").trim().length > 0 ||
    keywords.length > 0 ||
    keywordDraft.trim().length > 0;

  async function generateListingCopy() {
    if (
      !canGenerateAiContent ||
      !selectedMainCategory ||
      !selectedChildCategory
    ) {
      setDescriptionGenerationError(
        "Enter an item name and choose both a main category and subcategory first.",
      );
      return;
    }

    setIsGeneratingAiContent(true);
    setDescriptionGenerationError(null);
    setConfirmDescriptionReplacement(false);
    try {
      const generatedCopy = await generateSellerListingCopy({
        title: title.trim(),
        category_name: `${selectedMainCategory.name} / ${selectedChildCategory.label}`,
        type: listing.type,
      });
      if (
        generatedCopy.description.trim() ===
        "API key missing in application configuration."
      ) {
        throw new Error(
          "AI description generation is not configured. Please write the description manually or contact support.",
        );
      }
      if (!generatedCopy.description.trim()) {
        throw new Error(
          "The AI returned an empty description. Please try again.",
        );
      }
      const suggestedTitle = generatedCopy.suggested_title.trim();
      if (!suggestedTitle || suggestedTitle.length > 255) {
        throw new Error(
          "The AI returned an invalid item name. Please try again.",
        );
      }
      const generatedKeywords = mergeKeywords(generatedCopy.keywords);
      if (generatedKeywords.length === 0) {
        throw new Error("The AI returned no SEO keywords. Please try again.");
      }

      setTitle(suggestedTitle);
      setDescription(plainTextToRichText(generatedCopy.description));
      setKeywords(mergeKeywords(keywords, [keywordDraft], generatedKeywords));
      setKeywordDraft("");
      toast.success("AI title, description, and SEO keywords generated.");
    } catch (error) {
      const message = getAiGenerationError(error);
      setDescriptionGenerationError(message);
      toast.error(message);
    } finally {
      setIsGeneratingAiContent(false);
    }
  }

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="seller-item-dialog-title"
        className={[
          "max-h-[min(90vh,48rem)] w-full overflow-y-auto rounded-2xl border border-border bg-background shadow-2xl",
          action.type === "edit" || action.type === "media"
            ? "max-w-3xl"
            : "max-w-xl",
        ].join(" ")}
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
          <form onSubmit={submitEdit} className="space-y-6 p-5">
            <section className="space-y-4">
              <h3 className="font-semibold text-foreground">Item details</h3>
              <TextInput
                label="Item name"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setDescriptionGenerationError(null);
                }}
                required
                maxLength={255}
                disabled={isSaving || isGeneratingAiContent}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectDropdown
                  label="Main category"
                  options={mainCategoryOptions}
                  value={mainCategorySlug}
                  onChange={(event) => {
                    setMainCategorySlug(event.target.value);
                    setCategoryId("");
                  }}
                  placeholder="Choose a main category"
                  disabled={
                    categoriesLoading || mainCategoryOptions.length === 0
                  }
                />
                <SelectDropdown
                  label="Subcategory"
                  options={childCategoryOptions}
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  placeholder={
                    !mainCategorySlug
                      ? "Select a main category first"
                      : categoriesLoading
                        ? "Loading subcategories…"
                        : childCategoryOptions.length > 0
                          ? "Choose a subcategory"
                          : "No subcategories available"
                  }
                  disabled={
                    categoriesLoading ||
                    !mainCategorySlug ||
                    childCategoryOptions.length === 0
                  }
                />
              </div>
              {categoriesLoading && (
                <p className="text-xs text-muted">Loading category options…</p>
              )}
              {categoriesError && (
                <p role="alert" className="text-xs text-tertiary">
                  Category options could not be loaded: {categoriesError}
                </p>
              )}
              <div className="space-y-3 rounded-xl border border-border bg-surface/50 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Write with AI
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Generate a search-friendly item name, description, and
                      SEO keywords.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    loading={isGeneratingAiContent}
                    disabled={!canGenerateAiContent}
                    onClick={() => {
                      if (hasExistingAiContent) {
                        setConfirmDescriptionReplacement(true);
                        setDescriptionGenerationError(null);
                      } else {
                        void generateListingCopy();
                      }
                    }}
                  >
                    <Sparkles size={17} aria-hidden="true" />
                    {hasExistingAiContent
                      ? "Regenerate AI content"
                      : "Generate AI content"}
                  </Button>
                </div>
                <p className="text-xs text-muted">
                  Enter at least 3 characters in the item name and select a
                  main category and subcategory to enable generation.
                </p>
                {confirmDescriptionReplacement && (
                  <div className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-foreground">
                      Apply the generated title and description? This replaces
                      your current title and description, and adds SEO keywords
                      without removing your current keywords.
                    </p>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isGeneratingAiContent}
                        onClick={() =>
                          setConfirmDescriptionReplacement(false)
                        }
                      >
                        Keep current
                      </Button>
                      <Button
                        type="button"
                        loading={isGeneratingAiContent}
                        disabled={isGeneratingAiContent}
                        onClick={() => void generateListingCopy()}
                      >
                        Apply AI draft
                      </Button>
                    </div>
                  </div>
                )}
                {descriptionGenerationError && (
                  <p role="alert" className="text-sm text-tertiary">
                    {descriptionGenerationError}
                  </p>
                )}
              </div>
              <RichTextEditor
                label="Description"
                value={description}
                onChange={(value) => {
                  setDescription(value);
                  setDescriptionGenerationError(null);
                }}
                helperText="Describe the item or service clearly for buyers."
                disabled={isSaving || isGeneratingAiContent}
              />
            </section>

            <section className="space-y-4 border-t border-border pt-5">
              <h3 className="font-semibold text-foreground">
                Pricing and availability
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <InputGroup
                  label="Regular price"
                  helperText={
                    <p className="text-xs text-muted" aria-live="polite">
                      {localPriceHelper(
                        previewRegularPrice,
                        "regular_price",
                      ) ?? "Enter your price in GBP."}
                    </p>
                  }
                >
                  <span
                    aria-hidden="true"
                    className="flex w-11 flex-none items-center justify-center border-r border-border bg-surface text-sm font-medium text-muted"
                  >
                    £
                  </span>
                  <TextInput
                    aria-label="Regular price in GBP"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={14}
                    value={regularPrice}
                    onChange={(event) => {
                      setRegularPrice(normalizePriceDraft(event.target.value));
                      setEditError(null);
                    }}
                    onBlur={(event) =>
                      setRegularPrice(formatPriceDraft(event.target.value))
                    }
                    required
                    disabled={isSaving}
                    containerClassName="min-w-0 flex-1"
                    className="min-h-12! rounded-none! border-0! bg-transparent! px-3.5! focus:border-transparent! focus:ring-0!"
                  />
                </InputGroup>
                <InputGroup
                  label="Sale price"
                  helperText={
                    <p className="text-xs text-muted" aria-live="polite">
                      Optional. Must not exceed the regular price.
                      {localPriceHelper(previewSalesPrice, "sales_price") ? (
                        <span className="mt-1 block">
                          {localPriceHelper(previewSalesPrice, "sales_price")}
                        </span>
                      ) : null}
                    </p>
                  }
                >
                  <span
                    aria-hidden="true"
                    className="flex w-11 flex-none items-center justify-center border-r border-border bg-surface text-sm font-medium text-muted"
                  >
                    £
                  </span>
                  <TextInput
                    aria-label="Sale price in GBP"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={14}
                    value={salesPrice}
                    onChange={(event) => {
                      setSalesPrice(normalizePriceDraft(event.target.value));
                      setEditError(null);
                    }}
                    onBlur={(event) =>
                      setSalesPrice(formatPriceDraft(event.target.value))
                    }
                    disabled={isSaving}
                    containerClassName="min-w-0 flex-1"
                    className="min-h-12! rounded-none! border-0! bg-transparent! px-3.5! focus:border-transparent! focus:ring-0!"
                  />
                </InputGroup>
                <SelectDropdown
                  label="Status"
                  options={listingStatusOptions}
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as SellerListingStatus)
                  }
                />
                {listing.type === "service" && (
                  <SelectDropdown
                    label="Pricing model"
                    options={pricingModelOptions}
                    value={pricingModel}
                    onChange={(event) =>
                      setPricingModel(
                        event.target.value as ListingPricingModel | "",
                      )
                    }
                  />
                )}
              </div>
              {listing.type === "service" ? (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectDropdown
                      label="Delivery method"
                      options={[
                        { value: "remote", label: "Remote" },
                        { value: "onsite", label: "On-site" },
                        { value: "hybrid", label: "Hybrid" },
                      ]}
                      value={deliveryMethod}
                      onChange={(event) =>
                        setDeliveryMethod(event.target.value)
                      }
                      placeholder="Choose delivery method"
                    />
                    <EstimatedDeliveryTimeSelect
                      value={estimatedDeliveryTime}
                      onChange={setEstimatedDeliveryTime}
                    />
                    <TextInput
                      label="Available from"
                      type="time"
                      value={availableFrom}
                      onChange={(event) => setAvailableFrom(event.target.value)}
                    />
                    <TextInput
                      label="Available until"
                      type="time"
                      value={availableTo}
                      onChange={(event) => setAvailableTo(event.target.value)}
                    />
                  </div>
                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium text-foreground">
                      Available days
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {availableDayOptions.map(([day, label]) => (
                        <label
                          key={day}
                          className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-border px-3 text-sm text-foreground"
                        >
                          <input
                            type="checkbox"
                            checked={availableDays.includes(day)}
                            onChange={(event) =>
                              toggleAvailableDay(day, event.target.checked)
                            }
                            className="accent-primary"
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
              ) : (
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-foreground">
                    Shipping dimensions
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <TextInput
                      label="Weight"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={weight}
                      onChange={(event) => setWeight(event.target.value)}
                    />
                    <SelectDropdown
                      label="Weight unit"
                      options={weightUnitOptions}
                      value={weightUnit}
                      onChange={(event) =>
                        setWeightUnit(event.target.value as ListingWeightUnit)
                      }
                    />
                    <TextInput
                      label="Length"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={length}
                      onChange={(event) => setLength(event.target.value)}
                    />
                    <TextInput
                      label="Width"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={width}
                      onChange={(event) => setWidth(event.target.value)}
                    />
                    <TextInput
                      label="Height"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={height}
                      onChange={(event) => setHeight(event.target.value)}
                    />
                    <SelectDropdown
                      label="Dimension unit"
                      options={sizeUnitOptions}
                      value={sizeUnit}
                      onChange={(event) =>
                        setSizeUnit(event.target.value as ListingSizeUnit)
                      }
                    />
                  </div>
                </div>
              )}
              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="edit-listing-keyword-input"
                  className="text-sm font-medium text-foreground"
                >
                  SEO keywords
                </label>
                <div
                  role="group"
                  aria-label="SEO keywords"
                  className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-xl border border-border bg-background p-2 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
                >
                  {keywords.map((keyword) => (
                    <span
                      key={keyword}
                      className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary/10 py-1 pl-2.5 pr-1.5 text-xs font-medium text-primary"
                    >
                      <span className="break-all">{keyword}</span>
                      <button
                        type="button"
                        aria-label={`Remove keyword ${keyword}`}
                        onClick={() => removeKeyword(keyword)}
                        disabled={isSaving}
                        className="rounded-full p-0.5 text-primary/80 hover:bg-primary/10 hover:text-primary disabled:opacity-50"
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                  <input
                    id="edit-listing-keyword-input"
                    type="text"
                    value={keywordDraft}
                    onChange={(event) =>
                      handleKeywordDraftChange(event.target.value)
                    }
                    onKeyDown={handleKeywordKeyDown}
                    placeholder={
                      keywords.length > 0 ? "Add a keyword" : "Type a keyword"
                    }
                    aria-label="Add an SEO keyword"
                    autoComplete="off"
                    autoCapitalize="none"
                    disabled={isSaving}
                    className="min-h-8 min-w-28 flex-1 bg-transparent px-2 text-[16px] text-foreground outline-none placeholder:text-muted"
                  />
                </div>
                <p className="text-xs text-muted">
                  Press Enter or comma to add a keyword. Press Backspace on an
                  empty input to remove the last one.
                </p>
                <KeywordIdeas
                  existing={keywords}
                  onAdd={(idea) => addKeywordTokens([idea])}
                  disabled={isSaving}
                />
              </div>
              {editError && (
                <p role="alert" className="text-sm text-tertiary">
                  {editError}
                </p>
              )}
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={notifyUser}
                  onChange={(event) => setNotifyUser(event.target.checked)}
                  className="accent-primary"
                />
                Notify interested buyers about this listing
              </label>
              {listing.type === "product" && (
                <section className="space-y-2 rounded-xl border border-border bg-surface/50 p-4">
                  <h3 className="font-semibold text-foreground">
                    Google Merchant Center
                  </h3>
                  <Checkbox
                    label="Send this product to Google"
                    description="Ayokah’s administrator sends selected products to the Ayokah Merchant Center account."
                    checked={googleEnabled}
                    disabled={googleSaving || isSaving}
                    onChange={(event) => {
                      const enabled = event.target.checked;
                      void onGoogleToggle(listing.id, enabled)
                        .then(() => setGoogleEnabled(enabled))
                        .catch(() => undefined);
                    }}
                  />
                  <p className="text-xs capitalize text-muted">
                    Status: {listing.google_status.replaceAll("_", " ")}
                  </p>
                </section>
              )}
            </section>

            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" loading={isSaving}>
                Save changes
              </Button>
            </div>
          </form>
        )}

        {action.type === "media" && (
          <form onSubmit={submitMedia} className="space-y-6 p-5">
            {uploadProgress && (
              <SellerMediaUploadProgress progress={uploadProgress} />
            )}
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-foreground">Item images</h3>
                  <p className="mt-1 text-sm text-muted">
                    Keep 2–7 images. Choose one as the primary image.
                  </p>
                </div>
                <label
                  htmlFor="seller-listing-image-files"
                  className={[
                    "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-border px-3 text-sm font-medium text-foreground hover:bg-surface",
                    isSaving || images.length >= maxListingImages
                      ? "pointer-events-none opacity-50"
                      : "",
                  ].join(" ")}
                >
                  <ImagePlus size={17} aria-hidden="true" />
                  Add images
                </label>
                <input
                  id="seller-listing-image-files"
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={isSaving || images.length >= maxListingImages}
                  onChange={addImageFiles}
                  className="sr-only"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {images.map((image, index) => (
                  <div
                    key={image.key}
                    className="relative aspect-square overflow-hidden rounded-xl border border-border bg-surface"
                  >
                    <Image
                      src={image.url}
                      alt=""
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 50vw, 25vw"
                      className="object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove image ${index + 1}`}
                      onClick={() => removeImage(image.key)}
                      disabled={isSaving}
                      className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/90 text-tertiary shadow"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrimaryImage(image.key)}
                      disabled={isSaving}
                      aria-pressed={image.is_primary}
                      className="absolute bottom-2 left-2 inline-flex min-h-8 items-center gap-1.5 rounded-full bg-background/90 px-2.5 text-xs font-medium text-foreground shadow"
                    >
                      {image.is_primary ? (
                        <Check size={14} aria-hidden="true" />
                      ) : (
                        <Star size={14} aria-hidden="true" />
                      )}
                      {image.is_primary ? "Primary" : "Make primary"}
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted">
                {images.length} of {maxListingImages} images selected
              </p>
            </section>

            <section className="space-y-4 border-t border-border pt-5">
              <div>
                <h3 className="font-semibold text-foreground">Item video</h3>
                <p className="mt-1 text-sm text-muted">
                  Upload a video up to 50 MB, or add a public YouTube video link.
                </p>
              </div>
              {videoPreviewUrl ? (
                <video
                  src={videoPreviewUrl}
                  controls
                  playsInline
                  className="max-h-48 w-full max-w-xs rounded-xl bg-black"
                />
              ) : videoUrl && videoPublicId ? (
                <video
                  src={videoUrl}
                  controls
                  playsInline
                  className="max-h-48 w-full max-w-xs rounded-xl bg-black"
                />
              ) : youtubePreviewId ? (
                <YouTubeVideo
                  videoId={youtubePreviewId}
                  title="YouTube video preview"
                  className="aspect-video w-full max-w-xs rounded-xl bg-black"
                />
              ) : videoUrl && videoUrl === listing.video_url ? (
                <a
                  href={videoUrl}
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-primary underline"
                >
                  <Link2 size={16} aria-hidden="true" />
                  Open current video link
                </a>
              ) : (
                <p className="text-sm text-muted">No video added.</p>
              )}
              <div className={`grid gap-4 ${!videoFile && !videoUrl ? "sm:grid-cols-2" : ""}`}>
                {(!videoUrl || !!videoPublicId || !!videoFile) && (
                <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border px-3 text-sm font-medium text-foreground hover:bg-surface">
                  <ImagePlus size={17} aria-hidden="true" />
                  {videoFile ? "Choose another video" : "Upload video"}
                  <input
                    type="file"
                    accept="video/*"
                    onChange={chooseVideoFile}
                    disabled={isSaving}
                    className="sr-only"
                  />
                </label>
                )}
                {!videoFile && !videoPublicId && (
                <TextInput
                  label="YouTube video link"
                  type="url"
                  value={videoFile ? "" : videoUrl}
                  onChange={(event) => {
                    const nextUrl = event.target.value;
                    releaseVideoPreview();
                    setVideoFile(null);
                    setVideoPublicId(
                      nextUrl === listing.video_url
                        ? listing.video_public_id
                        : null,
                    );
                    setVideoUrl(nextUrl);
                    setMediaError(null);
                  }}
                  placeholder="https://www.youtube.com/watch?v=…"
                  helperText="Use a public YouTube video link."
                  disabled={isSaving}
                />
                )}
              </div>
              {(videoUrl || videoFile) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearVideo}
                  disabled={isSaving}
                >
                  Remove video
                </Button>
              )}
            </section>

            {mediaError && (
              <p role="alert" className="text-sm text-tertiary">
                {mediaError}
              </p>
            )}
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                loading={isSaving}
                disabled={images.length < 2 || images.length > maxListingImages}
              >
                Save media
              </Button>
            </div>
          </form>
        )}

        {action.type === "stock" && (
          <form onSubmit={submitStock} className="space-y-5 p-5">
            <div className="rounded-xl border border-border bg-surface/50 p-4">
              <p className="text-sm text-muted">Current stock</p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {action.listing.stock_quantity} units
              </p>
            </div>
            <TextInput
              label="Stock adjustment"
              type="number"
              step="1"
              value={stockAdjustment}
              onChange={(event) => {
                setStockAdjustment(event.target.value);
                setStockError(null);
              }}
              helperText="Use a positive number to add stock or a negative number to remove stock."
              required
            />
            <TextInput
              label="Adjustment note (optional)"
              value={stockNote}
              onChange={(event) => setStockNote(event.target.value)}
              maxLength={255}
              placeholder="e.g. New delivery received"
            />
            <p className="text-sm font-medium text-foreground">
              New stock:{" "}
              {stockAdjustment.trim() &&
              Number.isInteger(Number(stockAdjustment))
                ? action.listing.stock_quantity + Number(stockAdjustment)
                : action.listing.stock_quantity}{" "}
              units
            </p>
            {stockError && (
              <p role="alert" className="text-sm text-tertiary">
                {stockError}
              </p>
            )}
            <section className="space-y-3 border-t border-border pt-4">
              <h3 className="font-semibold text-foreground">
                Recent stock activity
              </h3>
              {stockHistoryLoading ? (
                <p className="text-sm text-muted">Loading stock activity…</p>
              ) : stockHistoryError ? (
                <p role="alert" className="text-sm text-tertiary">
                  {stockHistoryError}
                </p>
              ) : stockMovements.length === 0 ? (
                <p className="text-sm text-muted">
                  No stock changes have been recorded yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {stockMovements.map((movement) => (
                    <li
                      key={movement.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                    >
                      <div>
                        <p className="font-medium text-foreground">
                          {movement.quantity_before} → {movement.quantity_after}{" "}
                          units
                        </p>
                        <p className="text-xs text-muted">
                          {movement.note || movement.reason}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={[
                            "rounded-full px-2.5 py-1 text-xs font-bold",
                            movement.quantity_change > 0
                              ? "bg-green-100 text-green-800"
                              : "bg-tertiary/10 text-tertiary",
                          ].join(" ")}
                        >
                          {movement.quantity_change > 0 ? "+" : ""}
                          {movement.quantity_change}
                        </span>
                        <time
                          dateTime={movement.created_at}
                          className="mt-1 block text-[11px] text-muted"
                        >
                          {new Date(movement.created_at).toLocaleString()}
                        </time>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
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
                Loading variation options…
              </p>
            ) : attributesError ? (
              <p
                role="alert"
                className="rounded-xl bg-surface p-4 text-sm text-tertiary"
              >
                {attributesError}
              </p>
            ) : availableVariationAttributes.length === 0 ? (
              <p className="rounded-xl bg-surface p-4 text-sm text-muted">
                No active variation options are configured for this{" "}
                {listing.type}.
              </p>
            ) : (
              availableVariationAttributes.map((attribute) => (
                <fieldset key={attribute.id} className="space-y-3">
                  <legend className="font-medium text-foreground">
                    {attribute.name}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {attribute.values.map((value) => {
                      const checked =
                        selectedValues[attribute.slug]?.includes(value) ??
                        false;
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
            {selectedVariantCombinations.length > 0 && (
              <section className="space-y-3 rounded-xl border border-border p-4">
                <div>
                  <h3 className="font-semibold text-foreground">
                    Variant prices
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    Set an absolute price for a specific combination. Leave it
                    blank to use the listing price.
                  </p>
                </div>
                {tooManyVariantCombinations ? (
                  <p role="alert" className="text-sm text-tertiary">
                    There are {selectedVariantCombinations.length} combinations.
                    Select no more than {maxVariantCombinations} combinations to
                    manage variant prices.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {selectedVariantCombinations.map((combination) => {
                      const label = availableVariationAttributes
                        .filter((attribute) => combination[attribute.slug])
                        .map(
                          (attribute) =>
                            `${attribute.name}: ${combination[attribute.slug]}`,
                        )
                        .join(" · ");
                      const key = getVariantKey(combination);
                      return (
                        <TextInput
                          key={key}
                          label={label}
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={variantPriceDrafts[key] ?? ""}
                          onChange={(event) => {
                            setVariantPriceDrafts((current) => ({
                              ...current,
                              [key]: event.target.value,
                            }));
                            setVariantError(null);
                          }}
                          helperText={`Price in ${listing.currency}`}
                          disabled={isSaving}
                        />
                      );
                    })}
                  </div>
                )}
              </section>
            )}
            {variantError && (
              <p role="alert" className="text-sm text-tertiary">
                {variantError}
              </p>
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
                  availableVariationAttributes.length === 0 ||
                  tooManyVariantCombinations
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
              Delete{" "}
              <span className="font-medium text-foreground">
                {listing.title}
              </span>
              ? This action cannot be undone.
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
