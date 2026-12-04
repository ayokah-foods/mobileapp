import axios, { type AxiosResponse } from "axios";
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

export interface UploadTransferProgress {
  loadedBytes: number;
  totalBytes: number | null;
  percent: number | null;
}

export interface MediaUploadProgress {
  label: string;
  currentFile: number;
  totalFiles: number;
  completedFiles: number;
  stage: "preparing" | "uploading" | "processing" | "complete";
  transfer: UploadTransferProgress | null;
}

export interface CloudinaryImageUploadOptions {
  folder: string;
  signatureEndpoint: string;
  signatureParams?: Record<string, string>;
  allowedMimeTypes: ReadonlySet<string>;
  maxBytes: number;
  invalidTypeMessage: string;
  oversizeMessage: string;
  onUploadProgress?: (progress: UploadTransferProgress) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function uploadCloudinaryFormData(
  url: string,
  body: FormData,
  onUploadProgress?: (progress: UploadTransferProgress) => void,
): Promise<{ status: number; data: unknown }> {
  let response: AxiosResponse<unknown>;
  try {
    response = await axios.post<unknown>(url, body, {
      validateStatus: () => true,
      onUploadProgress: (event) => {
        const totalBytes =
          typeof event.total === "number" && event.total > 0
            ? event.total
            : null;
        onUploadProgress?.({
          loadedBytes: event.loaded,
          totalBytes,
          percent:
            totalBytes === null
              ? null
              : Math.min(100, (event.loaded / totalBytes) * 100),
        });
      },
    });
  } catch (error) {
    if (axios.isAxiosError(error) && !error.response) {
      throw new Error(
        "Could not connect to the image service. Check your connection and retry.",
      );
    }
    throw error;
  }
  return { status: response.status, data: response.data };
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
    { params: options.signatureParams ?? { folder: options.folder } },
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

  const response = await uploadCloudinaryFormData(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloud_name)}/image/upload`,
    body,
    options.onUploadProgress,
  );
  if (!isRecord(response.data)) {
    throw new Error("The image upload returned an invalid response.");
  }
  const result: CloudinaryUploadResponse = response.data;

  if (response.status < 200 || response.status >= 300) {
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
