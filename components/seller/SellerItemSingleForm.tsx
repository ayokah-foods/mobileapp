"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { KeywordIdeas } from "./KeywordIdeas";
import { Check, ChevronDown, Sparkles, Upload, X } from "lucide-react";
import toast from "react-hot-toast";
import { AxiosError } from "axios";
import { Button } from "@/components/common/Button";
import { Checkbox } from "@/components/common/Checkbox";
import { InputGroup } from "@/components/common/InputGroup";
import { ImagePicker } from "@/components/common/ImagePicker";
import { RadioGroup } from "@/components/common/Radio";
import RichTextEditor from "@/components/common/RichTextEditor";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { EstimatedDeliveryTimeSelect } from "@/components/common/EstimatedDeliveryTimeSelect";
import { TextInput } from "@/components/common/TextInput";
import { YouTubeVideo } from "@/components/common/YouTubeVideo";
import SellerMediaUploadProgress from "@/components/seller/SellerMediaUploadProgress";
import SellerCatalogChannelOptions from "@/components/seller/SellerCatalogChannelOptions";
import { youtubeVideoId } from "@/lib/youtube";
import {
  formatPriceDraft,
  mergeKeywords,
  normalizePriceDraft,
} from "@/lib/listingInput";
import {
  fetchCategoryChildrenBySlug,
  type CategoryChild,
  type RootCategory,
} from "@/services/categories";
import {
  createSellerListing,
  generateSellerListingCopy,
  previewSellerPrices,
  updateSellerListingMedia,
  uploadSellerListingImages,
  uploadSellerListingVideo,
  type GlobalAttribute,
  type ListingPricingModel,
  type ListingSizeUnit,
  type ListingWeightUnit,
  type SellerPricePreview,
  type UploadedSellerListingImage,
  type SellerCatalogChannel,
  type SellerCatalogChannelSelections,
} from "@/services/listings";
import { saveSellerGoogleProduct } from "@/services/googleMerchant";
import {
  saveSellerMetaCatalogProduct,
} from "@/services/metaCatalog";
import type { MediaUploadProgress } from "@/services/cloudinaryUploads";
import type { SellerShopResponse } from "@/services/sellerOnboarding";

interface SellerItemSingleFormProps {
  shop: SellerShopResponse;
  categories: RootCategory[];
  attributes: GlobalAttribute[];
}

interface SelectedImage {
  file: File;
  previewUrl: string;
  uploaded?: UploadedSellerListingImage;
}

interface ListingFormValues {
  title: string;
  description: string;
  mainCategorySlug: string;
  categoryId: string;
  status: "ACTIVE" | "DRAFT";
  regularPrice: string;
  salesPrice: string;
  stockQuantity: string;
  keywords: string[];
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

const pricingModelOptions: { value: ListingPricingModel; label: string }[] = [
  { value: "FIXED", label: "Fixed" },
  { value: "HOURLY", label: "Hourly" },
  { value: "DAILY", label: "Daily" },
  { value: "PER_PROJECT", label: "Per project" },
  { value: "QUOTE_BASED", label: "Quote based" },
];

const deliveryMethodOptions = [
  { value: "remote", label: "Remote" },
  { value: "onsite", label: "On-site" },
  { value: "hybrid", label: "Hybrid" },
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

const AI_GENERATION_USED_MESSAGE =
  "You only get one AI content generation attempt, and it has already been used.";

const shippingPresetKeys = ["small", "medium", "large"] as const;
type ShippingPresetKey = (typeof shippingPresetKeys)[number];
const shippingPresets: Record<
  ShippingPresetKey,
  {
    label: string;
    length: number;
    width: number;
    height: number;
    maxWeight: number;
  }
> = {
  small: {
    label: "Small",
    length: 60,
    width: 40,
    height: 20,
    maxWeight: 5,
  },
  medium: {
    label: "Medium",
    length: 80,
    width: 60,
    height: 40,
    maxWeight: 15,
  },
  large: {
    label: "Large",
    length: 140,
    width: 80,
    height: 60,
    maxWeight: 35,
  },
};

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

function optionalNumber(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function plainTextToRichText(value: string): string {
  return value
    .trim()
    .split(/\n{2,}/)
    .map(
      (paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`,
    )
    .join("");
}

function hasRichTextContent(value: string): boolean {
  return value.replace(/<[^>]*>/g, "").trim().length > 0;
}

function getWeightInKilograms(weight: number, unit: ListingWeightUnit): number {
  switch (unit) {
    case "G":
      return weight / 1000;
    case "LB":
      return weight * 0.453592;
    case "OZ":
      return weight * 0.0283495;
    case "KG":
      return weight;
  }
}

function getShippingWeightLimitError(
  weight: string,
  unit: ListingWeightUnit,
  presetKey: ShippingPresetKey | "",
): string | null {
  if (!presetKey || !weight.trim()) return null;
  const parsedWeight = Number(weight);
  if (!Number.isFinite(parsedWeight) || parsedWeight < 0) return null;

  const preset = shippingPresets[presetKey];
  if (getWeightInKilograms(parsedWeight, unit) <= preset.maxWeight) return null;
  return `${preset.label} parcel supports a maximum weight of ${preset.maxWeight} kg. Enter a lower weight or choose a larger preset.`;
}

function getShippingWeightError(
  weight: string,
  unit: ListingWeightUnit,
  presetKey: ShippingPresetKey | "",
): string | null {
  if (!presetKey) return null;
  const parsedWeight = Number(weight);
  if (!weight.trim() || !Number.isFinite(parsedWeight) || parsedWeight <= 0) {
    return "Enter the actual packed weight to use the selected parcel preset.";
  }
  return getShippingWeightLimitError(weight, unit, presetKey);
}

export default function SellerItemSingleForm({
  shop,
  categories,
  attributes,
}: SellerItemSingleFormProps) {
  const router = useRouter();
  const initialMainCategorySlug =
    categories.find((category) => category.id === shop.primary_category_id)
      ?.slug ?? "";
  const [childCategories, setChildCategories] = useState<CategoryChild[]>([]);
  const [childrenLoading, setChildrenLoading] = useState(
    initialMainCategorySlug !== "",
  );
  const [childrenError, setChildrenError] = useState<string | null>(null);
  const [childrenRetryKey, setChildrenRetryKey] = useState(0);
  const [values, setValues] = useState<ListingFormValues>(() => ({
    title: "",
    description: "",
    mainCategorySlug: initialMainCategorySlug,
    categoryId: "",
    status: "ACTIVE",
    regularPrice: "",
    salesPrice: "",
    stockQuantity: "",
    keywords: [],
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
  const [catalogChannels, setCatalogChannels] =
    useState<SellerCatalogChannelSelections>({
      google: false,
      meta: false,
    });
  const [images, setImages] = useState<SelectedImage[]>([]);
  const [mediaUploadProgress, setMediaUploadProgress] =
    useState<MediaUploadProgress | null>(null);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [videoError, setVideoError] = useState<string | null>(null);
  const [pricePreview, setPricePreview] = useState<{
    key: string;
    data: SellerPricePreview | null;
    error: string | null;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);
  const [hasUsedAiGeneration, setHasUsedAiGeneration] = useState(false);
  const [isVariationOptionsOpen, setIsVariationOptionsOpen] = useState(false);
  const [selectedShippingPreset, setSelectedShippingPreset] = useState<
    ShippingPresetKey | ""
  >("");
  const [keywordDraft, setKeywordDraft] = useState("");
  const [descriptionGenerationError, setDescriptionGenerationError] = useState<
    string | null
  >(null);
  const [confirmDescriptionReplacement, setConfirmDescriptionReplacement] =
    useState(false);
  const objectUrls = useRef(new Set<string>());
  const aiGenerationAttempted = useRef(false);
  const isProduct = shop.shop_type === "product";
  const youtubePreviewId = youtubeVideoId(videoUrl);
  const previewRegularPrice =
    values.regularPrice && Number(values.regularPrice) > 0
      ? values.regularPrice
      : null;
  const previewSalesPrice =
    values.salesPrice && Number(values.salesPrice) > 0
      ? values.salesPrice
      : null;
  const pricePreviewKey = JSON.stringify([
    previewRegularPrice,
    previewSalesPrice,
  ]);

  useEffect(
    () => () => {
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current.clear();
    },
    [],
  );

  useEffect(() => {
    if (!previewRegularPrice && !previewSalesPrice) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      previewSellerPrices(
        { regular_price: previewRegularPrice, sales_price: previewSalesPrice },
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
              error: getErrorMessage(error),
            });
          }
        });
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [previewRegularPrice, previewSalesPrice, pricePreviewKey]);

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
    if (!values.mainCategorySlug) return;
    const controller = new AbortController();
    fetchCategoryChildrenBySlug(values.mainCategorySlug, controller.signal)
      .then((children) => {
        if (!controller.signal.aborted) {
          setChildCategories(children);
          setChildrenError(null);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setChildCategories([]);
          setChildrenError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setChildrenLoading(false);
      });

    return () => controller.abort();
  }, [childrenRetryKey, values.mainCategorySlug]);

  function updateField<Key extends keyof ListingFormValues>(
    key: Key,
    value: ListingFormValues[Key],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function updateCatalogChannel(
    channel: SellerCatalogChannel,
    enabled: boolean,
  ) {
    setCatalogChannels((current) => ({ ...current, [channel]: enabled }));
  }

  function addKeywordTokens(keywordsToAdd: string[]) {
    setValues((current) => ({
      ...current,
      keywords: mergeKeywords(current.keywords, keywordsToAdd),
    }));
  }

  function handleKeywordDraftChange(draft: string) {
    const parts = draft.split(",");
    if (parts.length > 1) addKeywordTokens(parts.slice(0, -1));
    setKeywordDraft(parts[parts.length - 1] ?? "");
  }

  function handleKeywordKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addKeywordTokens([keywordDraft]);
      setKeywordDraft("");
    } else if (
      event.key === "Backspace" &&
      !keywordDraft &&
      values.keywords.length > 0
    ) {
      updateField("keywords", values.keywords.slice(0, -1));
    }
  }

  function removeKeyword(keywordToRemove: string) {
    updateField(
      "keywords",
      values.keywords.filter((keyword) => keyword !== keywordToRemove),
    );
  }

  function updateShippingField<
    Key extends
      | "weight"
      | "weightUnit"
      | "length"
      | "width"
      | "height"
      | "sizeUnit",
  >(key: Key, value: ListingFormValues[Key]) {
    if (key !== "weight" && key !== "weightUnit") {
      setSelectedShippingPreset("");
    }
    updateField(key, value);
  }

  function applyShippingPreset(presetKey: ShippingPresetKey) {
    const preset = shippingPresets[presetKey];
    setSelectedShippingPreset(presetKey);
    setValues((current) => ({
      ...current,
      length: String(preset.length),
      width: String(preset.width),
      height: String(preset.height),
      sizeUnit: "CM",
    }));
  }

  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selectedFiles.length === 0) return;

    if (selectedFiles.some((file) => !file.type.startsWith("image/"))) {
      toast.error("Choose image files only.");
      return;
    }
    if (images.length + selectedFiles.length > 7) {
      toast.error("A listing can have no more than 7 images.");
      return;
    }

    setImageUploadError(null);
    const selectedImages = selectedFiles.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      objectUrls.current.add(previewUrl);
      return { file, previewUrl };
    });
    setImages((current) => [...current, ...selectedImages]);
  }

  function removeImage(previewUrl: string) {
    setImageUploadError(null);
    URL.revokeObjectURL(previewUrl);
    objectUrls.current.delete(previewUrl);
    setImages((current) =>
      current.filter((image) => image.previewUrl !== previewUrl),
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
      const message = "Choose a valid video file.";
      setVideoError(message);
      toast.error(message);
      return;
    }
    if (file.size === 0 || file.size > 50 * 1024 * 1024) {
      const message =
        "Video files must be 50 MB or smaller. Use a link for larger videos.";
      setVideoError(message);
      toast.error(message);
      return;
    }
    releaseVideoPreview();
    const previewUrl = URL.createObjectURL(file);
    objectUrls.current.add(previewUrl);
    setVideoFile(file);
    setVideoPreviewUrl(previewUrl);
    setVideoUrl("");
    setVideoError(null);
  }

  function clearVideo() {
    releaseVideoPreview();
    setVideoFile(null);
    setVideoUrl("");
    setVideoError(null);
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

  function handleMainCategoryChange(slug: string) {
    if (slug === values.mainCategorySlug) {
      if (childrenError) retryChildren();
      return;
    }
    setChildCategories([]);
    setChildrenError(null);
    setChildrenLoading(slug !== "");
    setDescriptionGenerationError(null);
    setConfirmDescriptionReplacement(false);
    setValues((current) => ({
      ...current,
      mainCategorySlug: slug,
      categoryId: "",
    }));
  }

  function retryChildren() {
    setChildrenLoading(true);
    setChildrenError(null);
    setChildrenRetryKey((current) => current + 1);
  }

  function redirectToItems(notice: string, type: "success" | "error") {
    sessionStorage.setItem("seller-item-create-notice", notice);
    sessionStorage.setItem("seller-item-create-notice-type", type);
    window.location.replace("/seller/items");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const showValidationError = (message: string, selector: string) => {
      toast.error(message, { id: "seller-item-validation" });
      const target = form.querySelector<HTMLElement>(selector);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    const trimmedVideoUrl = videoUrl.trim();
    if (!values.title.trim() || values.title.trim().length > 255) {
      showValidationError(
        "Enter an item name with 1 to 255 characters.",
        "#item-name",
      );
      return;
    }
    if (!values.mainCategorySlug || !values.categoryId) {
      showValidationError(
        "Choose a main category and one of its subcategories.",
        values.mainCategorySlug ? "#item-subcategory" : "#item-main-category",
      );
      return;
    }

    const regularPrice = Number(values.regularPrice);
    const salesPrice = values.salesPrice.trim()
      ? Number(values.salesPrice)
      : null;
    if (!Number.isFinite(regularPrice) || regularPrice <= 0) {
      showValidationError(
        "Enter a regular price greater than zero.",
        "#item-regular-price",
      );
      return;
    }
    if (
      salesPrice !== null &&
      (!Number.isFinite(salesPrice) || salesPrice <= 0)
    ) {
      showValidationError(
        "Enter a sale price greater than zero or leave it blank.",
        "#item-sale-price",
      );
      return;
    }
    if (salesPrice !== null && salesPrice > regularPrice) {
      showValidationError(
        "Sale price cannot be higher than the regular price.",
        "#item-sale-price",
      );
      return;
    }
    if (
      !isProduct &&
      (!!values.availableFrom !== !!values.availableTo ||
        (values.availableFrom &&
          values.availableTo &&
          values.availableFrom >= values.availableTo))
    ) {
      showValidationError(
        "Enter a valid availability time range.",
        values.availableFrom ? "#item-available-until" : "#item-available-from",
      );
      return;
    }

    if (isProduct && !values.stockQuantity.trim()) {
      showValidationError("Enter the product's stock quantity.", "#item-stock");
      return;
    }
    const stockQuantity = isProduct ? Number(values.stockQuantity) : 0;
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      showValidationError(
        "Stock quantity must be a whole number of zero or more.",
        "#item-stock",
      );
      return;
    }
    const invalidMeasurement = isProduct
      ? (["weight", "length", "width", "height"] as const).find((field) => {
          const value = values[field];
          return (
            value.trim() !== "" &&
            (!Number.isFinite(Number(value)) || Number(value) < 0)
          );
        })
      : undefined;
    if (invalidMeasurement) {
      showValidationError(
        "Shipping measurements must be zero or a positive number.",
        `#item-${invalidMeasurement}`,
      );
      return;
    }
    const shippingWeightLimitError = isProduct
      ? getShippingWeightError(
          values.weight,
          values.weightUnit,
          selectedShippingPreset,
        )
      : null;
    if (shippingWeightLimitError) {
      showValidationError(shippingWeightLimitError, "#item-weight");
      return;
    }
    if (images.length < 2 || images.length > 7) {
      showValidationError(
        "Add between 2 and 7 images before creating the item.",
        "#item-images",
      );
      return;
    }
    if (videoError) {
      showValidationError(videoError, "#item-video");
      return;
    }
    if (trimmedVideoUrl && !youtubeVideoId(trimmedVideoUrl)) {
      showValidationError(
        "Enter a valid YouTube video link.",
        "#item-video-link",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      setImageUploadError(null);
      let uploadedImages: Awaited<ReturnType<typeof uploadSellerListingImages>>;
      try {
        uploadedImages = await uploadSellerListingImages(
          images.map((image) => image.file),
          {
            uploadedImages: images.map((image) => image.uploaded ?? null),
            onImageUploaded: (index, uploaded) => {
              setImages((current) =>
                current.map((image, imageIndex) =>
                  imageIndex === index ? { ...image, uploaded } : image,
                ),
              );
            },
            onProgress: setMediaUploadProgress,
          },
        );
      } catch (uploadError) {
        const message = getErrorMessage(uploadError);
        setImageUploadError(message);
        toast.error(message);
        return;
      }
      const selectedAttributes = Object.fromEntries(
        Object.entries(values.attributes).filter(
          ([, selected]) => selected.length > 0,
        ),
      );
      const keywords = mergeKeywords(values.keywords, [keywordDraft]);

      const listing = await createSellerListing({
        category_id: Number(values.categoryId),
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
          !isProduct && values.availableTo ? `${values.availableTo}:00` : null,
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

      const channelErrors: string[] = [];
      let videoSaveError: string | null = null;
      if (isProduct) {
        const selectedChannels = (
          ["google", "meta"] as const
        ).filter((channel) => catalogChannels[channel]);
        for (const channel of selectedChannels) {
          try {
            switch (channel) {
              case "google":
                await saveSellerGoogleProduct(listing.id, {
                  google_enabled: true,
                });
                break;
              case "meta":
                await saveSellerMetaCatalogProduct(listing.id, {
                  meta_enabled: true,
                  brand: null,
                  gtin: null,
                  mpn: null,
                  condition: "new",
                  google_product_category: null,
                  age_group: null,
                });
                break;
            }
          } catch (error) {
            channelErrors.push(`${channel}: ${getErrorMessage(error)}`);
          }
        }
      }

      if (videoFile || trimmedVideoUrl) {
        try {
          const uploadedVideo = videoFile
            ? await uploadSellerListingVideo(listing.id, videoFile, {
                onProgress: setMediaUploadProgress,
              })
            : null;
          await updateSellerListingMedia(listing.id, {
            images: listing.images,
            video_url: uploadedVideo?.url ?? trimmedVideoUrl,
            video_public_id: uploadedVideo?.public_id ?? null,
          });
        } catch (error) {
          videoSaveError = getErrorMessage(error);
        }
      }

      if (channelErrors.length > 0 || videoSaveError) {
        const failures = [
          ...channelErrors,
          ...(videoSaveError
            ? [
                `video: ${videoSaveError}. Add it from the item's media editor`,
              ]
            : []),
        ];
        redirectToItems(
          `Item created, but some details could not be saved: ${failures.join("; ")}. Review the item and retry the failed updates.`,
          "error",
        );
        return;
      }
      redirectToItems("Item created.", "success");
    } catch (error) {
      const message = getErrorMessage(error);
      toast.error(message);
    } finally {
      setMediaUploadProgress(null);
      setIsSubmitting(false);
    }
  }

  const variationAttributes = attributes.filter(
    (attribute) =>
      attribute.is_active &&
      (!attribute.listing_type ||
        attribute.listing_type === "both" ||
        attribute.listing_type === shop.shop_type),
  );
  const selectedVariationCount = variationAttributes.reduce(
    (count, attribute) =>
      count + (values.attributes[attribute.slug]?.length ?? 0),
    0,
  );
  const childCategoryOptions = childCategories
    .filter((category) => category.type === shop.shop_type)
    .map((category) => ({
      label: category.name,
      value: String(category.id),
    }));
  const selectedMainCategory = categories.find(
    (category) => category.slug === values.mainCategorySlug,
  );
  const selectedChildCategory = childCategories.find(
    (category) => String(category.id) === values.categoryId,
  );
  const canGenerateDescription =
    values.title.trim().length >= 3 &&
    values.title.trim().length <= 255 &&
    !!selectedMainCategory &&
    !!selectedChildCategory &&
    !childrenLoading &&
    !isSubmitting &&
    !hasUsedAiGeneration;
  const hasExistingAiContent =
    hasRichTextContent(values.description) ||
    values.keywords.length > 0 ||
    keywordDraft.trim().length > 0;

  async function generateListingCopy() {
    if (aiGenerationAttempted.current) {
      toast.error(AI_GENERATION_USED_MESSAGE);
      return;
    }
    if (
      !canGenerateDescription ||
      !selectedMainCategory ||
      !selectedChildCategory
    ) {
      setDescriptionGenerationError(
        "Enter an item name and choose both a main category and subcategory first.",
      );
      return;
    }

    aiGenerationAttempted.current = true;
    setHasUsedAiGeneration(true);
    setIsGeneratingDescription(true);
    setDescriptionGenerationError(null);
    setConfirmDescriptionReplacement(false);
    try {
      const generatedCopy = await generateSellerListingCopy({
        title: values.title.trim(),
        category_name: `${selectedMainCategory.name} / ${selectedChildCategory.name}`,
        type: shop.shop_type,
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

      updateField("title", suggestedTitle);
      updateField(
        "description",
        plainTextToRichText(generatedCopy.description),
      );
      updateField(
        "keywords",
        mergeKeywords(values.keywords, [keywordDraft], generatedKeywords),
      );
      setKeywordDraft("");
      toast.success(
        "AI title, description, and SEO keywords generated. Your one attempt has been used.",
      );
    } catch (error) {
      const message = getErrorMessage(error);
      setDescriptionGenerationError(message);
      toast.error(message);
    } finally {
      setIsGeneratingDescription(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      onInvalid={(event) => {
        event.preventDefault();
        const target = event.target;
        if (
          target instanceof HTMLInputElement &&
          event.currentTarget.querySelector(
            "input:invalid, select:invalid, textarea:invalid",
          ) === target
        ) {
          const label =
            target.getAttribute("aria-label") ??
            target.labels?.[0]?.textContent;
          toast.error(
            label
              ? `${label}: ${target.validationMessage}`
              : target.validationMessage,
            { id: "seller-item-validation" },
          );
          target.focus({ preventScroll: true });
          target.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }}
      className="space-y-6 rounded-2xl border border-border bg-background p-5 sm:p-7"
    >
      <section className="space-y-4">
        <div>
          <h2 className="font-semibold text-foreground">Item details</h2>
        </div>
        <TextInput
          id="item-name"
          label="Item name"
          value={values.title}
          onChange={(event) => {
            updateField("title", event.target.value);
            setDescriptionGenerationError(null);
          }}
          maxLength={255}
          required
          disabled={isSubmitting || isGeneratingDescription}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <SelectDropdown
            id="item-main-category"
            label="Main category"
            options={categories.map((category) => ({
              label: category.name,
              value: category.slug,
            }))}
            value={values.mainCategorySlug}
            onChange={(event) => handleMainCategoryChange(event.target.value)}
            placeholder={
              categories.length > 0
                ? "Choose a main category"
                : "No active categories"
            }
            disabled={
              isSubmitting || isGeneratingDescription || categories.length === 0
            }
            aria-required="true"
          />
          <SelectDropdown
            id="item-subcategory"
            label="Subcategory"
            options={childCategoryOptions}
            value={values.categoryId}
            onChange={(event) => {
              updateField("categoryId", event.target.value);
              setDescriptionGenerationError(null);
              setConfirmDescriptionReplacement(false);
            }}
            placeholder={
              !values.mainCategorySlug
                ? "Select a main category first"
                : childrenLoading
                  ? "Loading subcategories…"
                  : childrenError
                    ? "Could not load subcategories"
                    : childCategoryOptions.length > 0
                      ? "Choose a subcategory"
                      : "No subcategories available"
            }
            error={childrenError ?? undefined}
            disabled={
              isSubmitting ||
              isGeneratingDescription ||
              !values.mainCategorySlug ||
              childrenLoading ||
              childCategoryOptions.length === 0
            }
            aria-required="true"
          />
        </div>
        {childrenError && (
          <button
            type="button"
            onClick={retryChildren}
            disabled={isSubmitting || childrenLoading}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline disabled:opacity-50"
          >
            Retry loading subcategories
          </button>
        )}
        {values.mainCategorySlug &&
          !childrenLoading &&
          !childrenError &&
          childCategoryOptions.length === 0 && (
            <p role="alert" className="text-sm text-tertiary">
              This main category has no active subcategories for your shop type.
              Choose another main category to continue.
            </p>
          )}
        <div className="space-y-3 rounded-xl border border-border bg-surface/50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">
                Write with AI
              </p>
              <p className="mt-1 text-xs text-muted">
                Creates a search-friendly item name, description, and SEO
                keywords.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              loading={isGeneratingDescription}
              disabled={!canGenerateDescription || isGeneratingDescription}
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
          <p className="text-xs text-muted" role={hasUsedAiGeneration ? "status" : undefined}>
            {hasUsedAiGeneration
              ? "Your one AI content generation attempt has been used. You can still edit the item manually."
              : "Enter at least 3 characters in the item name and select a main category and subcategory to enable generation."}
          </p>
          {confirmDescriptionReplacement && (
            <div className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-foreground">
                Apply the generated title and description? This replaces any
                existing description and adds SEO keywords without removing your
                current keywords.
              </p>
              <div className="flex shrink-0 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDescriptionReplacement(false)}
                >
                  Keep current
                </Button>
                <Button
                  type="button"
                  loading={isGeneratingDescription}
                  disabled={isGeneratingDescription || hasUsedAiGeneration}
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
          value={values.description}
          onChange={(description) => {
            updateField("description", description);
            setDescriptionGenerationError(null);
          }}
          helperText="Use the toolbar to format your description."
          disabled={isSubmitting || isGeneratingDescription}
        />
        <div className="min-w-0 space-y-1.5">
          <label
            htmlFor="listing-seo-keyword-input"
            className="text-sm font-medium text-foreground"
          >
            SEO keywords
          </label>
          <div
            role="group"
            aria-label="SEO keywords"
            className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-xl border border-border bg-background p-2 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
          >
            {values.keywords.map((keyword) => (
              <span
                key={keyword}
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary/10 py-1 pl-2.5 pr-1.5 text-xs font-medium text-primary"
              >
                <span className="break-all">{keyword}</span>
                <button
                  type="button"
                  aria-label={`Remove keyword ${keyword}`}
                  onClick={() => removeKeyword(keyword)}
                  disabled={isSubmitting || isGeneratingDescription}
                  className="rounded-full p-0.5 text-primary/80 hover:bg-primary/10 hover:text-primary disabled:opacity-50"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </span>
            ))}
            <input
              id="listing-seo-keyword-input"
              type="text"
              value={keywordDraft}
              onChange={(event) => handleKeywordDraftChange(event.target.value)}
              onKeyDown={handleKeywordKeyDown}
              placeholder={
                values.keywords.length > 0 ? "Add a keyword" : "Type a keyword"
              }
              aria-label="Add an SEO keyword"
              autoComplete="off"
              autoCapitalize="none"
              disabled={isSubmitting || isGeneratingDescription}
              className="min-h-8 min-w-28 flex-1 bg-transparent px-2 text-[16px] text-foreground outline-none placeholder:text-muted"
            />
          </div>
          <p className="text-xs text-muted">
            Press Enter or comma to add a keyword. Press Backspace on an empty
            input to remove the last one.
          </p>
          <KeywordIdeas
            existing={values.keywords}
            onAdd={(idea) => addKeywordTokens([idea])}
            disabled={isSubmitting || isGeneratingDescription}
          />
        </div>
      </section>

      <section className="space-y-4 border-t border-border pt-6">
        <h2 className="font-semibold text-foreground">
          Pricing and availability
        </h2>
        <div
          className={`grid gap-4 ${
            isProduct ? "sm:grid-cols-2 xl:grid-cols-3" : "sm:grid-cols-2"
          }`}
        >
          <InputGroup
            label="Regular price"
            helperText={
              <p className="text-xs text-muted" aria-live="polite">
                {localPriceHelper(previewRegularPrice, "regular_price") ??
                  "Enter your price in GBP."}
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
              id="item-regular-price"
              aria-label="Regular price in GBP"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              maxLength={14}
              value={values.regularPrice}
              onChange={(event) =>
                updateField(
                  "regularPrice",
                  normalizePriceDraft(event.target.value),
                )
              }
              onBlur={(event) =>
                updateField(
                  "regularPrice",
                  formatPriceDraft(event.target.value),
                )
              }
              required
              disabled={isSubmitting}
              containerClassName="min-w-0 flex-1"
              className="min-h-12! rounded-none! border-0! bg-transparent! px-3.5! focus:border-transparent! focus:ring-0!"
            />
          </InputGroup>
          <InputGroup
            label="Sale price"
            helperText={
              <p className="text-xs text-muted">
                {localPriceHelper(previewSalesPrice, "sales_price") && (
                  <span className="block" aria-live="polite">
                    {localPriceHelper(previewSalesPrice, "sales_price")}
                  </span>
                )}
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
              id="item-sale-price"
              aria-label="Sale price in GBP"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              maxLength={14}
              value={values.salesPrice}
              onChange={(event) =>
                updateField(
                  "salesPrice",
                  normalizePriceDraft(event.target.value),
                )
              }
              onBlur={(event) =>
                updateField("salesPrice", formatPriceDraft(event.target.value))
              }
              disabled={isSubmitting}
              containerClassName="min-w-0 flex-1"
              className="min-h-12! rounded-none! border-0! bg-transparent! px-3.5! focus:border-transparent! focus:ring-0!"
            />
          </InputGroup>
          {isProduct ? (
            <TextInput
              id="item-stock"
              label="Stock quantity"
              type="number"
              min="0"
              step="1"
              value={values.stockQuantity}
              onChange={(event) =>
                updateField("stockQuantity", event.target.value)
              }
              required
              disabled={isSubmitting}
            />
          ) : (
            <div className="sm:col-span-2">
              <SelectDropdown
                name="service-pricing-model"
                label="Service pricing model"
                value={values.pricingModel}
                onChange={(event) => {
                  const option = pricingModelOptions.find(
                    (item) => item.value === event.target.value,
                  );
                  if (option) updateField("pricingModel", option.value);
                }}
                options={pricingModelOptions}
                disabled={isSubmitting}
              />
            </div>
          )}
        </div>

        {!isProduct && (
          <div className="grid gap-4 md:grid-cols-2">
            <SelectDropdown
              label="Delivery method"
              value={values.deliveryMethod}
              onChange={(event) =>
                updateField("deliveryMethod", event.target.value)
              }
              options={deliveryMethodOptions}
              placeholder="Choose delivery method"
              disabled={isSubmitting}
            />
            <EstimatedDeliveryTimeSelect
              value={values.estimatedDeliveryTime}
              onChange={(value) => updateField("estimatedDeliveryTime", value)}
              disabled={isSubmitting}
            />
          </div>
        )}

        <RadioGroup
          name="listing-status"
          label="Listing status"
          value={values.status}
          onChange={(value) =>
            updateField("status", value as "ACTIVE" | "DRAFT")
          }
          options={listingStatusOptions}
          className="grid gap-x-6 sm:grid-cols-2"
        />
      </section>

      {isProduct ? (
        <>
          <section className="space-y-4 border-t border-border pt-6">
            <div>
              <h2 className="font-semibold text-foreground">
                Shipping details
              </h2>
              <p className="mt-1 text-sm text-muted">
                These details can help with fulfilment.
              </p>
            </div>
            <SelectDropdown
              label="Package preset (optional)"
              options={shippingPresetKeys.map((presetKey) => {
                const preset = shippingPresets[presetKey];
                return {
                  value: presetKey,
                  label: `${preset.label} (${preset.length} x ${preset.width} x ${preset.height} cm, max ${preset.maxWeight} kg)`,
                };
              })}
              value={selectedShippingPreset}
              placeholder="Choose a parcel size"
              onChange={(event) =>
                applyShippingPreset(event.target.value as ShippingPresetKey)
              }
              helperText="Selecting a preset fills dimensions in cm. Enter the actual packed weight below (defaults to kg); it is required with a preset and must not exceed the listed maximum."
              disabled={isSubmitting}
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <TextInput
                id="item-weight"
                label="Weight"
                type="number"
                min={selectedShippingPreset ? "0.01" : "0"}
                step="0.01"
                value={values.weight}
                onChange={(event) =>
                  updateShippingField("weight", event.target.value)
                }
                error={
                  getShippingWeightError(
                    values.weight,
                    values.weightUnit,
                    selectedShippingPreset,
                  ) ?? undefined
                }
                required={Boolean(selectedShippingPreset)}
                disabled={isSubmitting}
              />
              <SelectDropdown
                label="Weight unit"
                options={weightUnitOptions}
                value={values.weightUnit}
                onChange={(event) =>
                  updateShippingField(
                    "weightUnit",
                    event.target.value as ListingWeightUnit,
                  )
                }
                disabled={isSubmitting}
              />
              <TextInput
                id="item-length"
                label="Length"
                type="number"
                min="0"
                step="0.01"
                value={values.length}
                onChange={(event) =>
                  updateShippingField("length", event.target.value)
                }
                disabled={isSubmitting}
              />
              <TextInput
                id="item-width"
                label="Width"
                type="number"
                min="0"
                step="0.01"
                value={values.width}
                onChange={(event) =>
                  updateShippingField("width", event.target.value)
                }
                disabled={isSubmitting}
              />
              <TextInput
                id="item-height"
                label="Height"
                type="number"
                min="0"
                step="0.01"
                value={values.height}
                onChange={(event) =>
                  updateShippingField("height", event.target.value)
                }
                disabled={isSubmitting}
              />
              <SelectDropdown
                label="Dimension unit"
                options={sizeUnitOptions}
                value={values.sizeUnit}
                onChange={(event) =>
                  updateShippingField(
                    "sizeUnit",
                    event.target.value as ListingSizeUnit,
                  )
                }
                disabled={isSubmitting}
              />
            </div>
          </section>

          <section className="border-t border-border pt-6">
            <button
              type="button"
              aria-expanded={isVariationOptionsOpen}
              aria-controls="listing-variation-options"
              onClick={() => setIsVariationOptionsOpen((isOpen) => !isOpen)}
              className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
            >
              <span className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="font-semibold text-foreground">
                  Variations
                </span>
                <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted">
                  Optional
                </span>
                {selectedVariationCount > 0 && (
                  <span className="text-xs font-medium text-primary">
                    {selectedVariationCount} selected
                  </span>
                )}
              </span>
              <ChevronDown
                size={18}
                aria-hidden="true"
                className={`shrink-0 text-muted transition-transform ${
                  isVariationOptionsOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <p className="mt-1 text-xs text-muted">
              Add relevant options for this listing type. Leave empty to skip.
            </p>
            <div
              id="listing-variation-options"
              hidden={!isVariationOptionsOpen}
              className="mt-3 space-y-3"
            >
              {variationAttributes.length === 0 ? (
                <p className="rounded-xl bg-surface p-3 text-sm text-muted">
                  No active variation options are available for this listing
                  type.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {variationAttributes.map((attribute) => (
                    <fieldset
                      key={attribute.id}
                      className="min-w-0 rounded-xl border border-border bg-surface/40 p-3"
                    >
                      <legend className="px-1 text-sm font-medium text-foreground">
                        {attribute.name}
                      </legend>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs text-muted">
                          Select options
                        </span>
                        {(values.attributes[attribute.slug]?.length ?? 0) >
                          0 && (
                          <span className="text-xs font-medium text-primary">
                            {values.attributes[attribute.slug].length} selected
                          </span>
                        )}
                      </div>
                      <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
                        {attribute.values.map((option) => (
                          <button
                            key={option}
                            type="button"
                            aria-label={`${attribute.name}: ${option}`}
                            aria-pressed={
                              values.attributes[attribute.slug]?.includes(
                                option,
                              ) ?? false
                            }
                            onClick={() =>
                              toggleAttributeValue(
                                attribute.slug,
                                option,
                                !values.attributes[attribute.slug]?.includes(
                                  option,
                                ),
                              )
                            }
                            disabled={isSubmitting}
                            className={[
                              "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1",
                              "text-xs font-medium transition-colors touch-manipulation",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                              values.attributes[attribute.slug]?.includes(
                                option,
                              )
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border bg-background text-foreground hover:border-primary/40 hover:bg-primary/5",
                              "disabled:cursor-not-allowed disabled:opacity-50",
                            ].join(" ")}
                          >
                            {values.attributes[attribute.slug]?.includes(
                              option,
                            ) && (
                              <Check
                                size={14}
                                aria-hidden="true"
                                className="shrink-0"
                              />
                            )}
                            {option}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      ) : (
        <section className="space-y-4 border-t border-border pt-6">
          <div>
            <h2 className="font-semibold text-foreground">
              Availability (If applicable)
            </h2>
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
              id="item-available-from"
              label="Available from"
              type="time"
              value={values.availableFrom}
              onChange={(event) =>
                updateField("availableFrom", event.target.value)
              }
              disabled={isSubmitting}
            />
            <TextInput
              id="item-available-until"
              label="Available until"
              type="time"
              value={values.availableTo}
              onChange={(event) =>
                updateField("availableTo", event.target.value)
              }
              disabled={isSubmitting}
            />
          </div>
        </section>
      )}

      <section
        id="item-images"
        tabIndex={-1}
        className="space-y-4 border-t border-border pt-6"
      >
        <div>
          <h2 className="font-semibold text-foreground">Listing images</h2>
          <p className="mt-1 text-sm text-muted">
            Upload 2–7 images (first is main). Large images auto-compress one by
            one.
          </p>
        </div>
        <ImagePicker
          label="Choose images"
          onChange={handleImageSelection}
          disabled={isSubmitting}
          addDisabled={images.length >= 7}
          minFiles={2}
          maxFiles={7}
          items={images.map((image, index) => ({
            id: image.previewUrl,
            url: image.previewUrl,
            alt: `Item image ${index + 1}`,
          }))}
          onRemove={removeImage}
          badge={(index) =>
            index === 0 ? (
              <span className="absolute bottom-2 left-2 rounded-md bg-background/90 px-2 py-1 text-xs font-medium text-foreground">
                Main image
              </span>
            ) : null
          }
        />
        {mediaUploadProgress?.label === "Item image" && (
          <SellerMediaUploadProgress progress={mediaUploadProgress} />
        )}
        {imageUploadError && (
          <p
            role="alert"
            className="rounded-xl border border-tertiary/30 bg-background p-3 text-sm text-tertiary"
          >
            {imageUploadError} Your selected images are kept. Submit again to
            retry only the images that have not completed.
          </p>
        )}
      </section>

      <section
        id="item-video"
        tabIndex={-1}
        className="space-y-4 border-t border-border pt-6"
      >
        <div>
          <h2 className="font-semibold text-foreground">
            Item video (optional)
          </h2>
          <p className="mt-1 text-sm text-muted">
            Upload a video up to 50 MB, or add a public YouTube video link.
          </p>
        </div>
        {mediaUploadProgress?.label === "Item video" && (
          <SellerMediaUploadProgress
            progress={mediaUploadProgress}
            description="Keep this page open while the video uploads and is processed. Uploads can take several minutes on mobile networks."
          />
        )}
        {videoPreviewUrl && (
          <video
            src={videoPreviewUrl}
            controls
            playsInline
            className="max-h-48 w-full max-w-xs rounded-xl bg-black"
          />
        )}
        {youtubePreviewId && (
          <YouTubeVideo
            videoId={youtubePreviewId}
            title="YouTube video preview"
            className="aspect-video w-full max-w-xs rounded-xl bg-black"
          />
        )}
        <div
          className={`grid gap-4 ${!videoFile && !videoUrl ? "sm:grid-cols-1" : ""}`}
        >
          {!videoUrl && (
            <label
              className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border px-3 text-sm font-medium text-foreground ${isSubmitting ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-surface"}`}
            >
              <Upload size={17} aria-hidden="true" />
              {videoFile ? "Replace this video" : "Upload video"}
              <input
                type="file"
                accept="video/*"
                onChange={chooseVideoFile}
                disabled={isSubmitting}
                className="sr-only"
              />
            </label>
          )}
          {!videoFile && (
            <TextInput
              id="item-video-link"
              label="YouTube video link"
              type="url"
              value={videoUrl}
              onChange={(event) => {
                setVideoUrl(event.target.value);
                setVideoError(null);
              }}
              disabled={isSubmitting}
              placeholder="https://www.youtube.com/watch?v=…"
              helperText="Use a public YouTube video link."
            />
          )}
        </div>
        {(videoFile || videoUrl || videoError) && (
          <Button
            type="button"
            variant="outline"
            onClick={clearVideo}
            disabled={isSubmitting}
          >
            Remove video
          </Button>
        )}
      </section>

      <section className="border-t border-border pt-6">
        <Checkbox
          label="Notify interested buyers"
          description="Send an email and push notification when this item is published."
          checked={values.notifyUser}
          onChange={(event) => updateField("notifyUser", event.target.checked)}
          disabled={isSubmitting}
        />
      </section>

      {isProduct && (
        <section className="border-t border-border pt-6">
          <SellerCatalogChannelOptions
            value={catalogChannels}
            disabled={isSubmitting}
            onChange={updateCatalogChannel}
          />
        </section>
      )}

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
