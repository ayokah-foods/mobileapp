import { apiClient } from "@/lib/api";

export type SellerShopType = "product" | "service";
export type SellerEntityType = "individual" | "business";
export type SellerIdentityType =
  | "passport"
  | "national_id"
  | "drivers_license"
  | "residence_permit"
  | "other";
export type SellerPayoutMethod =
  | "bank_account"
  | "mobile_money"
  | "paypal"
  | "other";

export interface SellerShopPayload {
  name: string;
  headline: string | null;
  description: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  country_code: string | null;
  postal_code: string | null;
  place_id: string | null;
  primary_category_id: number | null;
  logo: { url: string; public_id: string } | null;
  banner: { url: string; public_id: string } | null;
  remove_logo?: boolean;
  remove_banner?: boolean;
  vacation_mode: boolean;
  vacation_message: string | null;
  shop_type: SellerShopType;
  support_email: string | null;
  support_phone: string | null;
  social_links: Record<string, string> | null;
}

export interface SellerShopResponse {
  id: number;
  name: string;
  slug: string;
  shop_type: SellerShopType;
  primary_category_id: number | null;
  headline: string | null;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  country_code: string | null;
  postal_code: string | null;
  place_id: string | null;
  vacation_mode: boolean;
  vacation_message: string | null;
  support_email: string | null;
  support_phone: string | null;
  social_links: Record<string, string> | null;
}

export interface SellerProfileResponse {
  verification_status: "unsubmitted" | "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  payout_accounts: Array<{ id: number }>;
}

export interface SellerVerificationPayload {
  entity_type: SellerEntityType;
  business_name?: string;
  business_registration_number?: string;
  business_document_path?: string;
  identity_type: SellerIdentityType;
  identity_document_path: string;
  identity_no: string;
}

export interface SellerPayoutPayload {
  payout_method: SellerPayoutMethod;
  bank_name: string;
  account_name: string;
  account_number: string;
  iban: string | null;
  routing_number: string | null;
  swift_bic: string | null;
  currency: string;
  country_code: string;
  is_primary: true;
}

interface CloudinarySignature {
  signature: string;
  timestamp: number;
  api_key: string;
  cloud_name: string;
  folder: string;
  public_id: string;
  type: "authenticated";
}

interface CloudinaryShopImageSignature {
  signature: string;
  timestamp: number;
  api_key: string;
  cloud_name: string;
  folder: string;
}

interface CloudinaryUploadResponse {
  secure_url?: unknown;
  public_id?: unknown;
  error?: { message?: unknown };
}

export async function getMySellerProfile(): Promise<SellerProfileResponse> {
  const { data } =
    await apiClient.get<SellerProfileResponse>("/seller_profile/me");
  return data;
}

export async function getMySellerShop(): Promise<SellerShopResponse> {
  const { data } =
    await apiClient.get<SellerShopResponse>("/shops/me/storefront");
  return data;
}

export async function saveSellerShop(
  payload: SellerShopPayload,
): Promise<SellerShopResponse> {
  const { data } = await apiClient.put<SellerShopResponse>(
    "/shops/me/storefront",
    payload,
  );
  return data;
}

export async function uploadSellerShopImage(
  file: File,
): Promise<{ url: string; public_id: string }> {
  const allowedTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
  ]);
  if (!allowedTypes.has(file.type)) {
    throw new Error("Choose a JPG, PNG, WebP, or AVIF image.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Shop images must be smaller than 8 MB.");
  }

  const folder = "ayokah/shops";
  const { data: signature } = await apiClient.get<CloudinaryShopImageSignature>(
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

  const body = new FormData();
  body.append("file", file);
  body.append("api_key", signature.api_key);
  body.append("timestamp", String(signature.timestamp));
  body.append("signature", signature.signature);
  body.append("folder", signature.folder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloud_name)}/image/upload`,
    { method: "POST", body },
  );
  let result: CloudinaryUploadResponse;
  try {
    result = (await response.json()) as CloudinaryUploadResponse;
  } catch {
    throw new Error("The image upload returned an invalid response.");
  }
  if (typeof result !== "object" || result === null) {
    throw new Error("The image upload returned an invalid response.");
  }
  if (!response.ok) {
    const message = result.error?.message;
    throw new Error(
      typeof message === "string"
        ? message
        : `The image upload failed (HTTP ${response.status}).`,
    );
  }
  if (
    typeof result.secure_url !== "string" ||
    typeof result.public_id !== "string"
  ) {
    throw new Error("The image upload did not return a secure URL and ID.");
  }

  const secureUrl = new URL(result.secure_url);
  if (
    secureUrl.protocol !== "https:" ||
    secureUrl.hostname !== "res.cloudinary.com"
  ) {
    throw new Error("The image was not stored securely.");
  }
  return { url: secureUrl.toString(), public_id: result.public_id };
}

export async function submitSellerVerification(
  countryCode: string,
  payload: SellerVerificationPayload,
): Promise<SellerProfileResponse> {
  const { data } = await apiClient.post<SellerProfileResponse>(
    "/seller_profile/verify",
    payload,
    { params: { country_code: countryCode } },
  );
  return data;
}

export async function saveSellerPayoutAccount(
  payload: SellerPayoutPayload,
): Promise<void> {
  await apiClient.post("/seller_profile/payout-accounts", payload);
}

export async function uploadSellerDocument(
  file: File,
): Promise<string> {
  const allowedTypes = new Set([
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
  ]);
  if (!allowedTypes.has(file.type)) {
    throw new Error("Choose a PDF, JPG, PNG, or WebP document.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Each document must be smaller than 10 MB.");
  }

  const { data: signature } = await apiClient.get<CloudinarySignature>(
    "/cloudinary/seller-document-upload-signature",
  );
  const resourceType = file.type === "application/pdf" ? "raw" : "image";
  const body = new FormData();
  body.append("file", file);
  body.append("api_key", signature.api_key);
  body.append("timestamp", String(signature.timestamp));
  body.append("signature", signature.signature);
  body.append("folder", signature.folder);
  body.append("public_id", signature.public_id);
  body.append("type", signature.type);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloud_name)}/${resourceType}/upload`,
    { method: "POST", body },
  );
  const result = (await response.json()) as CloudinaryUploadResponse;

  if (!response.ok) {
    const message = result.error?.message;
    throw new Error(
      typeof message === "string"
        ? message
        : "The document upload failed. Please try again.",
    );
  }
  if (typeof result.secure_url !== "string") {
    throw new Error("Cloudinary did not return a secure document URL.");
  }

  const secureUrl = new URL(result.secure_url);
  if (
    secureUrl.protocol !== "https:" ||
    secureUrl.hostname !== "res.cloudinary.com" ||
    !secureUrl.pathname.split("/").includes("authenticated")
  ) {
    throw new Error("The document was not stored as a private asset.");
  }

  return secureUrl.toString();
}
