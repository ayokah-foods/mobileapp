import { apiClient } from "@/lib/api";
import {
  uploadCloudinaryFormData,
  type MediaUploadProgress,
  type UploadTransferProgress,
} from "@/services/cloudinaryUploads";

export interface ListingImage {
  url: string;
  public_id?: string | null;
  is_primary?: boolean;
}

export interface ListingVariantPrice {
  attributes: Record<string, string>;
  price: number;
}

export interface InventoryMovement {
  id: number;
  quantity_before: number;
  quantity_change: number;
  quantity_after: number;
  reason: string;
  note: string | null;
  created_at: string;
}

export interface CategoryListing {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  type: "product" | "service";
  regular_price: number;
  sales_price: number | null;
  currency: string;
  display_regular_price: number;
  display_sales_price: number | null;
  display_currency: string;
  conversion_rate: number | null;
  conversion_applied: boolean;
  images: ListingImage[];
  video_url?: string | null;
  video_public_id?: string | null;
  variant_prices?: ListingVariantPrice[] | null;
  shop?: {
    name: string;
    slug: string;
    state: string | null;
    country: string | null;
    average_rating: number;
    review_count: number;
  } | null;
}

export interface PublicListingDetail extends CategoryListing {
  average_rating: number | null;
  review_count: number;
  reviews: {
    author: string;
    rating: number;
    comment: string;
    created_at: string;
  }[];
  stock_quantity: number;
  views: number;
  attributes: Record<string, unknown> | null;
  description_text?: string | null;
  keywords?: string[] | null;
  pricing_model?: ListingPricingModel | null;
  delivery_method?: string | null;
  estimated_delivery_time?: string | null;
  available_days?: string[] | null;
  available_from?: string | null;
  available_to?: string | null;
  parent_category: {
    id: number;
    name: string;
    slug: string;
    type: "product" | "service";
  } | null;
  category: {
    id: number;
    name: string;
    slug: string;
    type: string;
    is_active: boolean;
  } | null;
}

export interface ListingSuggestion {
  id: number;
  title: string;
  slug: string;
  image_url: string | null;
}

export const LISTING_SUGGESTION_MIN_QUERY_LENGTH = 3;
export const LISTING_SUGGESTION_DEBOUNCE_MS = 350;

export async function fetchListingSuggestions(
  query: string,
  signal?: AbortSignal,
): Promise<ListingSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < LISTING_SUGGESTION_MIN_QUERY_LENGTH) return [];
  const { data } = await apiClient.get<ListingSuggestion[]>(
    "/search-suggestions/listings",
    { params: { q: trimmed }, signal },
  );
  return data;
}

export async function fetchPopularSearchTerms(
  signal?: AbortSignal,
): Promise<string[]> {
  const { data } = await apiClient.get<string[]>(
    "/search-suggestions/popular",
    { signal },
  );
  return data;
}

export function getListingDescription(
  listing: PublicListingDetail,
): string | null | undefined {
  return listing.type === "service" && listing.description_text !== undefined
    ? listing.description_text
    : listing.description;
}

export interface CategoryListingsPage {
  total: number;
  limit: number;
  offset: number;
  currency: string;
  items: CategoryListing[];
}

export interface ListingCollectionResponse {
  total: number;
  currency?: string;
  items: CategoryListing[];
}

export type HomepageListing = Omit<
  Pick<
    CategoryListing,
    | "id"
    | "title"
    | "slug"
    | "type"
    | "regular_price"
    | "sales_price"
    | "currency"
    | "display_regular_price"
    | "display_sales_price"
    | "display_currency"
    | "conversion_rate"
    | "conversion_applied"
    | "images"
    | "video_url"
  >,
  never
> & {
  shop: { name: string; slug: string } | null;
};

export interface HomepageFeedRow {
  category: {
    id: number;
    name: string;
    slug: string;
    type: "product" | "service";
    description: string | null;
    icon_url: string | null;
    banner_url: string | null;
  };
  product_count: number;
  items: HomepageListing[];
}

export async function fetchHomepageFeed(
  signal?: AbortSignal,
  requestContext?: CategoryListingsRequestContext,
): Promise<HomepageFeedRow[]> {
  const { data } = await apiClient.get<{ rows: HomepageFeedRow[] }>(
    "/listings/homepage",
    {
      signal,
      ...getPublicListingRequestConfig(requestContext),
    },
  );
  return data.rows;
}

export interface CategoryListingsRequestContext {
  forwardedFor?: string | null;
  countryCode?: string | null;
  currency?: string | null;
}

interface CategoryListingsParams {
  limit?: number;
  offset?: number;
  search?: string;
  listingType?: "product" | "service";
}

export type PublicListingsParams = CategoryListingsParams;

export type SellerListingStatus =
  | "DRAFT"
  | "ACTIVE"
  | "INACTIVE"
  | "ARCHIVED";

export type SellerCatalogChannel = "google" | "meta";

export type SellerCatalogChannelSelections = Record<
  SellerCatalogChannel,
  boolean
>;

export interface SellerListing {
  id: number;
  shop_id: number;
  category_id: number | null;
  category?: { id: number; name: string; slug: string; type: string } | null;
  title: string;
  slug: string;
  description: string | null;
  type: "product" | "service";
  status: SellerListingStatus;
  google_enabled: boolean;
  google_status: string;
  meta_enabled: boolean;
  meta_status: string;
  meta_brand: string | null;
  meta_gtin: string | null;
  meta_mpn: string | null;
  meta_condition: "new" | "refurbished" | "used";
  google_product_category: string | null;
  age_group: "newborn" | "infant" | "toddler" | "kids" | "adult" | null;
  regular_price: number;
  sales_price: number | null;
  currency: string;
  sku: string | null;
  stock_quantity: number;
  views: number;
  attributes: Record<string, unknown> | null;
  variant_prices: ListingVariantPrice[] | null;
  images: ListingImage[];
  video_url: string | null;
  video_public_id: string | null;
  keywords: string[] | null;
  notify_user: boolean;
  pricing_model: ListingPricingModel | null;
  delivery_method: string | null;
  estimated_delivery_time: string | null;
  available_days: string[] | null;
  available_from: string | null;
  available_to: string | null;
  weight: number | null;
  weight_unit: ListingWeightUnit | null;
  length: number | null;
  width: number | null;
  height: number | null;
  size_unit: ListingSizeUnit | null;
  created_at: string;
  updated_at: string;
}

export interface SellerListingsPage {
  total: number;
  limit: number;
  offset: number;
  items: SellerListing[];
}

export interface SellerListingsParams {
  limit?: number;
  offset?: number;
  search?: string;
  status?: SellerListingStatus;
  listingType?: "product" | "service";
}

export interface GlobalAttribute {
  id: number;
  name: string;
  slug: string;
  values: string[];
  listing_type: "product" | "service" | "both";
  is_required: boolean;
  is_active: boolean;
}

export type ListingPricingModel =
  | "FIXED"
  | "HOURLY"
  | "DAILY"
  | "PER_PROJECT"
  | "QUOTE_BASED";

export type ListingWeightUnit = "KG" | "G" | "LB" | "OZ";
export type ListingSizeUnit = "CM" | "M" | "INCH" | "FT";

export interface SellerListingDetailsPatch {
  category_id?: number | null;
  title?: string;
  description?: string | null;
  regular_price?: number;
  sales_price?: number | null;
  status?: SellerListingStatus;
  keywords?: string[] | null;
  notify_user?: boolean;
  pricing_model?: ListingPricingModel | null;
  delivery_method?: string | null;
  estimated_delivery_time?: string | null;
  available_days?: string[] | null;
  available_from?: string | null;
  available_to?: string | null;
  weight?: number | null;
  weight_unit?: ListingWeightUnit | null;
  length?: number | null;
  width?: number | null;
  height?: number | null;
  size_unit?: ListingSizeUnit | null;
}

export interface SellerListingCreatePayload {
  category_id: number | null;
  title: string;
  description: string | null;
  type: "product" | "service";
  status: SellerListingStatus;
  regular_price: number;
  sales_price: number | null;
  stock_quantity: number;
  images: Array<{ url: string; public_id: string; is_primary: boolean }>;
  keywords: string[] | null;
  notify_user: boolean;
  pricing_model: ListingPricingModel | null;
  delivery_method: string | null;
  estimated_delivery_time: string | null;
  available_days: string[] | null;
  available_from: string | null;
  available_to: string | null;
  weight: number | null;
  weight_unit: ListingWeightUnit | null;
  length: number | null;
  width: number | null;
  height: number | null;
  size_unit: ListingSizeUnit | null;
  attributes: Record<string, string[]> | null;
}

export interface SellerPricePreview {
  currency: string;
  regular_price: number | null;
  sales_price: number | null;
}

export async function previewSellerPrices(
  payload: { regular_price: string | null; sales_price: string | null },
  signal?: AbortSignal,
): Promise<SellerPricePreview> {
  const { data } = await apiClient.post<SellerPricePreview>(
    "/listings/seller/price-preview",
    payload,
    { signal },
  );
  return data;
}

export interface BulkListingUploadResponse {
  job_id: number;
  message: string;
  total_rows_detected: number;
  job_status: "PROCESSING" | "SUCCESS" | "PARTIAL" | "FAILED" | "CANCELLED";
  success_count: number;
  failure_count: number;
  errors: string[];
  processed_rows?: number;
  progress_percent?: number;
  current_step?: string;
  progress_log?: string[];
  cancel_requested?: boolean;
}

export interface GeneratedSellerListingCopy {
  suggested_title: string;
  description: string;
  keywords: string[];
}

interface CloudinaryListingUploadSignature {
  signature: string;
  timestamp: number;
  api_key: string;
  cloud_name: string;
  folder: string;
}

export interface UploadedSellerListingImage {
  url: string;
  public_id: string;
  is_primary: boolean;
}

export interface SellerListingImageUploadOptions {
  uploadedImages?: Array<UploadedSellerListingImage | null>;
  onImageUploaded?: (
    index: number,
    image: UploadedSellerListingImage,
  ) => void;
  onProgress?: (progress: MediaUploadProgress) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function createSellerListing(
  payload: SellerListingCreatePayload,
): Promise<SellerListing> {
  const { data } = await apiClient.post<SellerListing>("/listings", payload);
  return data;
}

export async function generateSellerListingCopy(payload: {
  title: string;
  category_name: string;
  type: "product" | "service";
}): Promise<GeneratedSellerListingCopy> {
  const { data } = await apiClient.post<GeneratedSellerListingCopy>(
    "/listings/ai-generate",
    payload,
  );
  return data;
}

export async function uploadSellerListingImages(
  files: File[],
  options?: SellerListingImageUploadOptions,
): Promise<UploadedSellerListingImage[]> {
  if (files.length < 2 || files.length > 7) {
    throw new Error("Choose between 2 and 7 listing images.");
  }

  const uploadedImages = await uploadSellerListingImageFiles(files, options);
  return uploadedImages.map((image, index) => ({
    ...image,
    is_primary: index === 0,
  }));
}

export async function uploadSellerListingImageFiles(
  files: File[],
  options?: SellerListingImageUploadOptions,
): Promise<UploadedSellerListingImage[]> {
  if (files.length < 1 || files.length > 7) {
    throw new Error("Choose between 1 and 7 listing images.");
  }
  if (files.some((file) => !file.type.startsWith("image/"))) {
    throw new Error("Only image files can be uploaded.");
  }

  const uploadedImages: UploadedSellerListingImage[] = new Array(files.length);
  let completedImages = 0;
  const pendingIndexes: number[] = [];
  files.forEach((_, index) => {
    const uploaded = options?.uploadedImages?.[index];
    if (uploaded) {
      uploadedImages[index] = { ...uploaded, is_primary: false };
      completedImages += 1;
    } else {
      pendingIndexes.push(index);
    }
  });
  if (pendingIndexes.length === 0) return uploadedImages;

  const folder = "ayokah/listings";
  options?.onProgress?.({
    label: "Item image",
    currentFile: pendingIndexes[0] + 1,
    totalFiles: files.length,
    completedFiles: completedImages,
    stage: "preparing",
    transfer: null,
  });
  const { data: signature } =
    await apiClient.get<CloudinaryListingUploadSignature>(
      "/cloudinary/upload-signature",
      { params: { folder } },
    );

  if (
    !signature.signature ||
    !signature.api_key ||
    !signature.cloud_name ||
    !Number.isInteger(signature.timestamp) ||
    signature.timestamp <= 0 ||
    signature.folder !== folder
  ) {
    throw new Error("The image upload service returned invalid credentials.");
  }

  for (const index of pendingIndexes) {
    options?.onProgress?.({
      label: "Item image",
      currentFile: index + 1,
      totalFiles: files.length,
      completedFiles: completedImages,
      stage: "preparing",
      transfer: null,
    });
    const file = await optimizeListingImage(files[index]);
    options?.onProgress?.({
      label: "Item image",
      currentFile: index + 1,
      totalFiles: files.length,
      completedFiles: completedImages,
      stage: "uploading",
      transfer: null,
    });

    const body = new FormData();
    body.append("file", file);
    body.append("api_key", signature.api_key);
    body.append("timestamp", String(signature.timestamp));
    body.append("signature", signature.signature);
    body.append("folder", signature.folder);

    let response: { status: number; data: unknown };
    try {
      response = await uploadCloudinaryFormData(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloud_name)}/image/upload`,
        body,
        (transfer) =>
          options?.onProgress?.({
            label: "Item image",
            currentFile: index + 1,
            totalFiles: files.length,
            completedFiles: completedImages,
            stage: "uploading",
            transfer,
          }),
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not connect to the image service. Check your connection and retry.";
      throw new Error(
        `Image ${index + 1}: ${message} Completed images are kept.`,
      );
    }
    if (!isRecord(response.data)) {
      throw new Error(`Image ${index + 1} returned an invalid response.`);
    }
    const result = response.data;

    if (response.status < 200 || response.status >= 300) {
      const cloudinaryError = isRecord(result.error) ? result.error : null;
      const message = cloudinaryError?.message;
      throw new Error(
        `Image ${index + 1}: ${
          typeof message === "string"
            ? message
            : `Upload failed (HTTP ${response.status}).`
        }`,
      );
    }

    if (
      typeof result.secure_url !== "string" ||
      typeof result.public_id !== "string"
    ) {
      throw new Error(
        `Image ${index + 1} did not return a secure URL and public ID.`,
      );
    }

    const secureUrl = new URL(result.secure_url);
    if (
      secureUrl.protocol !== "https:" ||
      secureUrl.hostname !== "res.cloudinary.com"
    ) {
      throw new Error(`Image ${index + 1} was not stored securely.`);
    }

    const uploaded = {
      url: secureUrl.toString(),
      public_id: result.public_id,
      is_primary: false,
    };
    uploadedImages[index] = uploaded;
    completedImages += 1;
    options?.onImageUploaded?.(index, uploaded);
    options?.onProgress?.({
      label: "Item image",
      currentFile: index + 1,
      totalFiles: files.length,
      completedFiles: completedImages,
      stage: "complete",
      transfer: {
        loadedBytes: file.size,
        totalBytes: file.size,
        percent: 100,
      },
    });
  }

  return uploadedImages;
}

async function optimizeListingImage(file: File): Promise<File> {
  if (
    ![
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/heic",
      "image/heif",
      "image/avif",
    ].includes(file.type) ||
    file.size <= 350_000
  ) {
    return file;
  }
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(
    1,
    1280 / Math.max(bitmap.width, bitmap.height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return file;
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  let smallestBlob: Blob | null = null;
  for (const quality of [0.76, 0.66, 0.56]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );
    if (blob && (!smallestBlob || blob.size < smallestBlob.size)) {
      smallestBlob = blob;
    }
    if (blob && blob.size <= 500_000) break;
  }
  return smallestBlob && smallestBlob.size < file.size
    ? new File([smallestBlob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, {
        type: "image/webp",
      })
    : file;
}

export async function uploadSellerListingVideo(
  listingId: number,
  file: File,
  options?: {
    onProgress?: (progress: MediaUploadProgress) => void;
  },
): Promise<{ url: string; public_id: string; bytes: number }> {
  const maxVideoSizeBytes = 50 * 1024 * 1024;
  if (!file.type.startsWith("video/")) {
    throw new Error("Choose a valid video file.");
  }
  if (file.size === 0 || file.size > maxVideoSizeBytes) {
    throw new Error("Video files must be 50 MB or smaller. Use a link for larger videos.");
  }

  options?.onProgress?.({
    label: "Item video",
    currentFile: 1,
    totalFiles: 1,
    completedFiles: 0,
    stage: "preparing",
    transfer: null,
  });
  const body = new FormData();
  body.append("file", file);
  const { data } = await apiClient.post<{
    url: string;
    public_id: string;
    bytes: number;
  }>(`/listings/${listingId}/video`, body, {
    // Large video transfers can take many minutes on slow mobile connections.
    timeout: 0,
    onUploadProgress: (event) => {
      const totalBytes =
        typeof event.total === "number" && event.total > 0
          ? event.total
          : null;
      const transfer: UploadTransferProgress = {
        loadedBytes: event.loaded,
        totalBytes,
        percent:
          totalBytes === null
            ? null
            : Math.min(100, (event.loaded / totalBytes) * 100),
      };
      options?.onProgress?.({
        label: "Item video",
        currentFile: 1,
        totalFiles: 1,
        completedFiles: 0,
        stage: transfer.percent === 100 ? "processing" : "uploading",
        transfer,
      });
    },
  });
  options?.onProgress?.({
    label: "Item video",
    currentFile: 1,
    totalFiles: 1,
    completedFiles: 1,
    stage: "complete",
    transfer: {
      loadedBytes: file.size,
      totalBytes: file.size,
      percent: 100,
    },
  });
  return data;
}

export async function uploadBulkSellerListings(
  file: File,
): Promise<BulkListingUploadResponse> {
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    throw new Error("Upload an .xlsx workbook. Legacy .xls files are not supported.");
  }

  const body = new FormData();
  body.append("file", file);
  const { data } = await apiClient.post<BulkListingUploadResponse>(
    "/listings/bulk-upload",
    body,
  );
  return data;
}

export async function fetchBulkSellerListingUpload(
  jobId: number,
): Promise<BulkListingUploadResponse> {
  const { data } = await apiClient.get<BulkListingUploadResponse>(
    `/listings/bulk-upload/${jobId}`,
    { params: { _t: Date.now() } },
  );
  return data;
}

export async function startAvilaRemainingImport(): Promise<BulkListingUploadResponse> {
  const { data } = await apiClient.post<BulkListingUploadResponse>(
    "/listings/avila/import",
  );
  return data;
}

export async function cancelAvilaRemainingImport(
  jobId: number,
): Promise<BulkListingUploadResponse> {
  const { data } = await apiClient.post<BulkListingUploadResponse>(
    `/listings/avila/import/${jobId}/cancel`,
  );
  return data;
}

export async function startAvilaAiEnrichment(): Promise<BulkListingUploadResponse> {
  const { data } = await apiClient.post<BulkListingUploadResponse>(
    "/listings/avila/ai-enrich",
  );
  return data;
}

export async function downloadSellerListingTemplate(): Promise<{
  blob: Blob;
  filename: string;
}> {
  const response = await apiClient.get<Blob>("/listings/bulk-upload/template", {
    responseType: "blob",
  });
  const disposition = String(response.headers["content-disposition"] ?? "");
  const encodedFilename = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const plainFilename = disposition.match(/filename="?([^";]+)"?/i)?.[1];
  let filename = plainFilename || "ayokah_bulk_upload_template.xlsx";
  if (encodedFilename) {
    try {
      filename = decodeURIComponent(encodedFilename);
    } catch {
      filename = plainFilename || "ayokah_bulk_upload_template.xlsx";
    }
  }

  return { blob: response.data, filename };
}

export async function downloadSellerListingsExport(): Promise<{
  blob: Blob;
  filename: string;
}> {
  const response = await apiClient.post<Blob>(
    "/listings/bulk-download",
    undefined,
    { responseType: "blob" },
  );
  const disposition = String(response.headers["content-disposition"] ?? "");
  const encodedFilename = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const plainFilename = disposition.match(/filename="?([^";]+)"?/i)?.[1];
  let filename = plainFilename || "ayokah_listings_export.xlsx";
  if (encodedFilename) {
    try {
      filename = decodeURIComponent(encodedFilename);
    } catch {
      filename = plainFilename || "ayokah_listings_export.xlsx";
    }
  }

  return { blob: response.data, filename };
}

function getRequestHeaders(
  requestContext?: CategoryListingsRequestContext,
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (requestContext?.forwardedFor) {
    headers["x-forwarded-for"] = requestContext.forwardedFor;
  }
  if (requestContext?.countryCode) {
    headers["x-country-code"] = requestContext.countryCode;
  }
  if (requestContext?.currency) {
    headers["x-currency-code"] = requestContext.currency;
  }
  return headers;
}

function getPublicListingRequestConfig(
  requestContext?: CategoryListingsRequestContext,
) {
  return {
    headers: getRequestHeaders(requestContext),
    _skipCountryCodeFallback: true,
  };
}

export async function fetchPublicListings(
  params: PublicListingsParams = {},
  signal?: AbortSignal,
  requestContext?: CategoryListingsRequestContext,
): Promise<CategoryListingsPage> {
  const { data } = await apiClient.get<CategoryListingsPage>("/listings", {
    params: {
      limit: params.limit ?? 20,
      offset: params.offset ?? 0,
      ...(params.search ? { search_query: params.search } : {}),
      ...(params.listingType ? { listing_type: params.listingType } : {}),
    },
    ...getPublicListingRequestConfig(requestContext),
    signal,
  });

  return data;
}

export async function fetchPublicListingDetail(
  slug: string,
  requestContext?: CategoryListingsRequestContext,
): Promise<PublicListingDetail> {
  const { data } = await apiClient.get<PublicListingDetail>(
    `/listings/details/${encodeURIComponent(slug)}`,
    getPublicListingRequestConfig(requestContext),
  );
  return data;
}

export async function fetchCategoryListingsBySlug(
  slug: string,
  params: CategoryListingsParams = {},
  signal?: AbortSignal,
  requestContext?: CategoryListingsRequestContext,
): Promise<CategoryListingsPage> {
  const { data } = await apiClient.get<CategoryListingsPage>(
    `/listings/category/${encodeURIComponent(slug)}`,
    {
      params: {
        limit: params.limit ?? 20,
        offset: params.offset ?? 0,
        ...(params.search ? { search: params.search } : {}),
        ...(params.listingType ? { listing_type: params.listingType } : {}),
      },
      ...getPublicListingRequestConfig(requestContext),
      signal,
    },
  );

  return data;
}

export async function fetchPublicListingsByShopSlug(
  shopSlug: string,
  params: CategoryListingsParams = {},
  signal?: AbortSignal,
  requestContext?: CategoryListingsRequestContext,
): Promise<ListingCollectionResponse> {
  const { data } = await apiClient.get<ListingCollectionResponse>(
    `/listings/shop/${encodeURIComponent(shopSlug)}`,
    {
      params: {
        limit: params.limit ?? 20,
        offset: params.offset ?? 0,
      },
      ...getPublicListingRequestConfig(requestContext),
      signal,
    },
  );
  return data;
}

export async function fetchListingRecommendations(
  limit: number,
  excludeListingId: number,
  signal?: AbortSignal,
  requestContext?: CategoryListingsRequestContext,
): Promise<ListingCollectionResponse> {
  const { data } = await apiClient.get<ListingCollectionResponse>(
    "/listings/recommendations",
    {
      params: { limit, exclude_listing_id: excludeListingId },
      ...getPublicListingRequestConfig(requestContext),
      signal,
    },
  );
  return data;
}

export async function fetchRelatedListings(
  listingId: number,
  limit = 6,
  signal?: AbortSignal,
  requestContext?: CategoryListingsRequestContext,
): Promise<ListingCollectionResponse> {
  const { data } = await apiClient.get<ListingCollectionResponse>(
    `/listings/related/${listingId}`,
    {
      params: { limit },
      ...getPublicListingRequestConfig(requestContext),
      signal,
    },
  );
  return data;
}

export async function fetchBoughtTogetherListings(
  listingId: number,
  limit = 6,
  signal?: AbortSignal,
  requestContext?: CategoryListingsRequestContext,
): Promise<ListingCollectionResponse> {
  const { data } = await apiClient.get<ListingCollectionResponse>(
    `/listings/bought-together/${listingId}`,
    {
      params: { limit },
      ...getPublicListingRequestConfig(requestContext),
      signal,
    },
  );
  return data;
}

export async function fetchRecentlyViewedListings(
  listingIds: number[],
  signal?: AbortSignal,
  requestContext?: CategoryListingsRequestContext,
): Promise<ListingCollectionResponse> {
  const { data } = await apiClient.get<ListingCollectionResponse>(
    "/listings/recently-viewed",
    {
      params: { listing_ids: listingIds.slice(0, 20) },
      paramsSerializer: { indexes: null },
      ...getPublicListingRequestConfig(requestContext),
      signal,
    },
  );
  return data;
}

export async function fetchSellerListings(
  params: SellerListingsParams = {},
  signal?: AbortSignal,
): Promise<SellerListingsPage> {
  const { data } = await apiClient.get<SellerListingsPage>(
    "/listings/seller/my-listings",
    {
      params: {
        limit: params.limit ?? 10,
        offset: params.offset ?? 0,
        ...(params.search ? { search_query: params.search } : {}),
        ...(params.status ? { status_filter: params.status } : {}),
        ...(params.listingType ? { listing_type: params.listingType } : {}),
      },
      signal,
    },
  );
  return data;
}

export async function fetchGlobalAttributes(
  signal?: AbortSignal,
): Promise<GlobalAttribute[]> {
  const { data } = await apiClient.get<GlobalAttribute[]>("/attributes", {
    signal,
  });
  return data;
}

export async function patchSellerListing(
  listingId: number,
  payload: SellerListingDetailsPatch,
): Promise<SellerListing> {
  const { data } = await apiClient.patch<SellerListing>(
    `/listings/${listingId}`,
    payload,
  );
  return data;
}

export async function updateSellerListingMedia(
  listingId: number,
  payload: {
    images: ListingImage[];
    video_url: string | null;
    video_public_id: string | null;
  },
): Promise<SellerListing> {
  const { data } = await apiClient.patch<SellerListing>(
    `/listings/${listingId}/media`,
    payload,
  );
  return data;
}

export async function updateSellerListingStock(
  listingId: number,
  adjustment: number,
  note?: string,
): Promise<SellerListing> {
  const { data } = await apiClient.patch<SellerListing>(
    `/listings/${listingId}/stock`,
    { adjustment, note },
  );
  return data;
}

export async function fetchSellerListingStockMovements(
  listingId: number,
  signal?: AbortSignal,
): Promise<InventoryMovement[]> {
  const { data } = await apiClient.get<InventoryMovement[]>(
    `/listings/${listingId}/stock/movements`,
    { signal },
  );
  return data;
}

export async function updateSellerListingAttributes(
  listingId: number,
  attributes: Record<string, unknown>,
  variantPrices: ListingVariantPrice[],
): Promise<SellerListing> {
  const { data } = await apiClient.patch<SellerListing>(
    `/listings/${listingId}/attributes`,
    { attributes, variant_prices: variantPrices },
  );
  return data;
}

export async function deleteSellerListing(listingId: number): Promise<void> {
  await apiClient.delete(`/listings/${listingId}`);
}
