import { apiClient } from "@/lib/api";

interface CloudinaryUploadSignature {
  signature: string;
  timestamp: number;
  api_key: string;
  cloud_name: string;
  folder: string;
}

export interface CloudinaryUploadResponse {
  secure_url?: unknown;
  public_id?: unknown;
  error?: { message?: unknown };
}

export interface CloudinaryImageUploadOptions {
  folder: string;
  signatureEndpoint: string;
  allowedMimeTypes: ReadonlySet<string>;
  maxBytes: number;
  invalidTypeMessage: string;
  oversizeMessage: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function uploadCloudinaryImage(
  file: File,
  options: CloudinaryImageUploadOptions,
): Promise<{ url: string; public_id: string }> {
  if (!options.allowedMimeTypes.has(file.type)) {
    throw new Error(options.invalidTypeMessage);
  }
  if (file.size > options.maxBytes) {
    throw new Error(options.oversizeMessage);
  }

  const { data: signature } = await apiClient.get<CloudinaryUploadSignature>(
    options.signatureEndpoint,
    { params: { folder: options.folder } },
  );
  if (
    !signature.signature ||
    !signature.api_key ||
    !signature.cloud_name ||
    !Number.isInteger(signature.timestamp) ||
    signature.timestamp <= 0 ||
    signature.folder !== options.folder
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
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The image upload returned an invalid response.");
  }
  if (!isRecord(payload)) {
    throw new Error("The image upload returned an invalid response.");
  }
  const result: CloudinaryUploadResponse = payload;

  if (!response.ok) {
    const message = isRecord(result.error) ? result.error.message : null;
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

  let secureUrl: URL;
  try {
    secureUrl = new URL(result.secure_url);
  } catch {
    throw new Error("The image upload returned an invalid secure URL.");
  }
  if (
    secureUrl.protocol !== "https:" ||
    secureUrl.hostname !== "res.cloudinary.com"
  ) {
    throw new Error("The image was not stored securely.");
  }

  return { url: secureUrl.toString(), public_id: result.public_id };
}
