import { apiClient } from "@/lib/api";

export type SellerShopType = "product" | "service";
export type SellerEntityType = "individual" | "business";
export type SellerIdentityType =
  | "bvn"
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

export function hasSellerShopDescription(
  description: string | null | undefined,
): boolean {
  return Boolean(
    description
      ?.replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;|&#160;|&#xA0;/gi, " ")
      .trim(),
  );
}

export function hasRequiredSellerShopDetails(
  shop:
    | Pick<SellerShopResponse, "name" | "primary_category_id" | "description">
    | null
    | undefined,
): boolean {
  return Boolean(
    shop &&
      shop.name.trim().length >= 2 &&
      shop.name.trim().length <= 150 &&
      typeof shop.primary_category_id === "number" &&
      Number.isInteger(shop.primary_category_id) &&
      shop.primary_category_id > 0 &&
      hasSellerShopDescription(shop.description),
  );
}

export interface SellerProfileResponse {
  id: number;
  user_id: number;
  entity_type: SellerEntityType;
  business_name: string | null;
  business_registration_number: string | null;
  business_document_path: string | null;
  verification_status: "unsubmitted" | "pending" | "approved" | "rejected";
  identity_type: SellerIdentityType | null;
  identity_document_path: string | null;
  identity_verified: boolean;
  rejection_reason: string | null;
  submitted_at: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
  payout_accounts: SellerPayoutAccount[];
}

export type SellerVerificationProfileResponse = Omit<
  SellerProfileResponse,
  "payout_accounts"
>;

export interface SellerVerificationDocumentLinks {
  identity_document_url: string | null;
  identity_document_is_pdf: boolean;
  business_document_url: string | null;
  business_document_is_pdf: boolean;
}

export interface SellerPayoutAccount {
  id: number;
  seller_profile_id: number;
  payout_method: SellerPayoutMethod;
  bank_name: string;
  bank_code?: string | null;
  account_name: string;
  account_number: string;
  iban: string | null;
  routing_number: string | null;
  swift_bic: string | null;
  currency: string;
  country_code: string | null;
  is_primary: boolean;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface SellerVerificationPayload {
  entity_type: SellerEntityType;
  business_name?: string;
  business_registration_number?: string;
  business_document_path?: string;
  identity_type: SellerIdentityType;
  identity_document_path: string | null;
  identity_no: string;
}

export interface SellerPayoutPayload {
  payout_method: SellerPayoutMethod;
  bank_name: string;
  bank_code: string | null;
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

export async function getMySellerVerificationProfile(): Promise<SellerVerificationProfileResponse> {
  const { data } = await apiClient.get<SellerVerificationProfileResponse>(
    "/seller_profile/verification",
  );
  return data;
}

export async function getMySellerVerificationDocumentLinks(): Promise<SellerVerificationDocumentLinks> {
  const { data } = await apiClient.get<SellerVerificationDocumentLinks>(
    "/seller_profile/verification/documents",
  );
  return data;
}

export async function getMySellerPayoutAccounts(): Promise<
  SellerPayoutAccount[]
> {
  const { data } = await apiClient.get<SellerPayoutAccount[]>(
    "/seller_profile/payout-accounts",
  );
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
    "image/jpg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
    "image/avif",
  ]);
  if (!allowedTypes.has(file.type)) {
    throw new Error("Choose a JPG, PNG, JPEG, WebP, HEIC, HEIF, or AVIF image.");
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
  verificationToken: string,
): Promise<SellerPayoutAccount> {
  const { data } = await apiClient.post<SellerPayoutAccount>(
    "/seller_profile/payout-accounts",
    { ...payload, verification_token: verificationToken },
  );
  return data;
}

export interface NigerianBank {
  name: string;
  code: string;
}

export async function fetchNigerianPayoutBanks(): Promise<NigerianBank[]> {
  const { data } = await apiClient.get<NigerianBank[]>(
    "/seller_profile/payout-banks",
    { params: { country_code: "NG" } },
  );
  return data;
}

export interface ResolvedNigerianAccount {
  account_name: string;
  account_number: string;
  bank_code: string;
  match_status: string;
  match_percentage: number | null;
}

export async function resolveNigerianPayoutAccount(
  accountNumber: string,
  bankCode: string,
): Promise<ResolvedNigerianAccount> {
  const { data } = await apiClient.post<ResolvedNigerianAccount>(
    "/seller_profile/payout-accounts/resolve-ng",
    { account_number: accountNumber, bank_code: bankCode },
  );
  return data;
}

export async function uploadSellerDocument(
  file: File,
): Promise<string> {
  const allowedTypes = new Set([
    "application/pdf",
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
  ]);
  if (!allowedTypes.has(file.type)) {
    throw new Error("Choose a PDF, JPG, JPEG, PNG, WebP, HEIC, or HEIF document.");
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
