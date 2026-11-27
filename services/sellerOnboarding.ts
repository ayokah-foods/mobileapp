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
  postal_code: string | null;
  primary_category_id: number | null;
  logo: null;
  banner: null;
  vacation_mode: false;
  vacation_message: null;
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

interface CloudinaryUploadResponse {
  secure_url?: unknown;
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
