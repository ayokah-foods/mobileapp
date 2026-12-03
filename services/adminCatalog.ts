import { apiClient } from "@/lib/api";
import { uploadCloudinaryImage } from "@/services/cloudinaryUploads";

export type CatalogListingType = "product" | "service";
export type AttributeListingType = CatalogListingType | "both";
export type ServiceListingStatus = "ACTIVE" | "INACTIVE";

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  type: CatalogListingType;
  parent_id: number | null;
  is_active: boolean;
  is_featured: boolean;
  display_order: number;
  icon_url: string | null;
  icon_public_id: string | null;
  banner_url: string | null;
  banner_public_id: string | null;
  created_at: string;
  updated_at: string;
  children: AdminCategory[] | null;
}

export interface CategoryPayload {
  name: string;
  description: string | null;
  type: CatalogListingType;
  parent_id: number | null;
  is_active: boolean;
  is_featured: boolean;
  display_order: number;
  icon_url: string | null;
  icon_public_id: string | null;
  banner_url: string | null;
  banner_public_id: string | null;
}

export interface AdminAttribute {
  id: number;
  name: string;
  slug: string;
  values: string[];
  listing_type: AttributeListingType;
  is_required: boolean;
  is_active: boolean;
}

export interface AttributePayload {
  name: string;
  values: string[];
  listing_type: AttributeListingType;
  is_required: boolean;
  is_active: boolean;
}

const CATEGORY_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/avif",
]);

export async function uploadAdminCategoryImage(file: File) {
  return uploadCloudinaryImage(file, {
    folder: "ayokah/categories",
    signatureEndpoint: "/cloudinary/admin-category-upload-signature",
    allowedMimeTypes: CATEGORY_IMAGE_TYPES,
    maxBytes: 8 * 1024 * 1024,
    invalidTypeMessage:
      "Choose a JPG, PNG, JPEG, WebP, HEIC, HEIF, or AVIF image.",
    oversizeMessage: "Category images must be no larger than 8 MB.",
  });
}

export async function setAdminServiceStatus(
  listingId: number,
  status: ServiceListingStatus,
) {
  const { data } = await apiClient.patch<{ id: number; status: ServiceListingStatus }>(
    `/admin/people/services/${listingId}/status`,
    { status },
  );
  return data;
}

export async function fetchAdminCategories(type?: CatalogListingType) {
  const { data } = await apiClient.get<AdminCategory[]>("/categories/admin", {
    params: { type },
  });
  return data;
}

export async function createAdminCategory(payload: CategoryPayload) {
  const { data } = await apiClient.post<AdminCategory>("/categories", payload);
  return data;
}

export async function updateAdminCategory(
  categoryId: number,
  payload: CategoryPayload,
) {
  const { data } = await apiClient.put<AdminCategory>(
    `/categories/${categoryId}`,
    payload,
  );
  return data;
}

export async function deleteAdminCategory(categoryId: number) {
  await apiClient.delete(`/categories/${categoryId}`);
}

export async function fetchAdminAttributes(params: {
  search?: string;
  listingType?: AttributeListingType;
  isActive?: boolean;
}) {
  const { data } = await apiClient.get<AdminAttribute[]>("/attributes/admin", {
    params: {
      search: params.search || undefined,
      listing_type: params.listingType,
      is_active: params.isActive,
    },
  });
  return data;
}

export async function createAdminAttribute(payload: AttributePayload) {
  const { data } = await apiClient.post<AdminAttribute>("/attributes", payload);
  return data;
}

export async function updateAdminAttribute(
  attributeId: number,
  payload: AttributePayload,
) {
  const { data } = await apiClient.put<AdminAttribute>(
    `/attributes/${attributeId}`,
    payload,
  );
  return data;
}

export async function deleteAdminAttribute(attributeId: number) {
  await apiClient.delete(`/attributes/${attributeId}`);
}
