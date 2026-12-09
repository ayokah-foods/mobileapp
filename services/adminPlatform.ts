import { apiClient } from "@/lib/api";
import {
  uploadCloudinaryImage,
  type UploadTransferProgress,
} from "@/services/cloudinaryUploads";

export type AdminModuleKey =
  | "dashboard"
  | "orders"
  | "catalog"
  | "shipments"
  | "service"
  | "growth"
  | "finance"
  | "people"
  | "integrations"
  | "search_demand"
  | "platform";

export interface AdminModule {
  key: AdminModuleKey;
  label: string;
}

export interface AdminModulePermission {
  module: AdminModuleKey;
  can_view: boolean;
  can_manage: boolean;
}

export interface AdminMyPermissions {
  role: "admin" | "staff";
  permissions: AdminModulePermission[];
}

export interface AdminCountry {
  id: number;
  name: string;
  code: string;
  iso3: string | null;
  dial_code: string;
  currency_code: string;
  flag: string | null;
  is_active: boolean;
  phone_digits: number;
  phone_placeholder: string | null;
}

export type AdminCountryPayload = Omit<AdminCountry, "id">;

export type ShippingProviderKey =
  | "terminal"
  | "sendcloud"
  | "shipbubble"
  | "easyship"
  | "sevenfeastr"
  | "sendstack"
  | "jumia"
  | "easypost";

export interface AdminShippingProvider {
  provider: ShippingProviderKey;
  label: string;
  is_enabled: boolean;
  priority_order: number | null;
  credentials_configured: boolean;
}

export interface AdminStaff {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  permissions: AdminModulePermission[];
}

export interface AdminStaffInvitation {
  id: number;
  email: string;
  first_name: string;
  last_name: string | null;
  status: "pending" | "expired";
  created_at: string;
  expires_at: string;
}

export interface AdminStaffDirectory {
  staff: AdminStaff[];
  invitations: AdminStaffInvitation[];
}

export interface AdminAuditLog {
  id: number;
  actor_id: number | null;
  actor_name: string | null;
  actor_email: string | null;
  module: AdminModuleKey | "unknown";
  action: string;
  resource_path: string;
  status_code: number;
  created_at: string;
}

export interface AdminAuditLogPage {
  items: AdminAuditLog[];
  total: number;
  limit: number;
  offset: number;
}

export interface AdminUserActivityLog {
  id: number;
  user_name: string | null;
  user_email: string | null;
  activity_type: string;
  status: string;
  created_at: string;
}

export interface AdminUserActivityLogPage {
  items: AdminUserActivityLog[];
  total: number;
  limit: number;
  offset: number;
}

export interface AdminNotificationDevice {
  id: string;
  device_type: string;
  registered_at: string | null;
  last_seen_at: string | null;
  user_id: number | null;
  user_name: string | null;
  user_role: string | null;
}

export interface AdminNotificationDevicePage {
  items: AdminNotificationDevice[];
  total: number;
  limit: number;
  offset: number;
}

export interface AdminNotificationBroadcastResult {
  targeted: number;
  sent: number;
  failed: number;
  removed_invalid_tokens: number;
}

export async function fetchAdminMyPermissions(): Promise<AdminMyPermissions> {
  const { data } = await apiClient.get<AdminMyPermissions>(
    "/admin/platform/me/permissions",
  );
  return data;
}

export async function fetchAdminNotificationDevices(
  limit = 50,
  offset = 0,
): Promise<AdminNotificationDevicePage> {
  const { data } = await apiClient.get<AdminNotificationDevicePage>(
    "/notifications/admin/devices",
    { params: { limit, offset } },
  );
  return data;
}

export async function sendAdminNotification(payload: {
  title: string;
  body: string;
  image_url?: string;
}): Promise<AdminNotificationBroadcastResult> {
  const { data } = await apiClient.post<AdminNotificationBroadcastResult>(
    "/notifications/broadcast",
    payload,
  );
  return data;
}

export const ADMIN_NOTIFICATION_IMAGE_MAX_BYTES = 1024 * 1024;
const NOTIFICATION_IMAGE_TYPES = new Set(["image/jpeg", "image/png"]);

export async function uploadAdminNotificationImage(
  file: File,
  onProgress?: (progress: UploadTransferProgress) => void,
): Promise<{ url: string; public_id: string }> {
  return uploadCloudinaryImage(file, {
    folder: "ayokah/notifications",
    signatureEndpoint: "/cloudinary/admin-notification-upload-signature",
    allowedMimeTypes: NOTIFICATION_IMAGE_TYPES,
    maxBytes: ADMIN_NOTIFICATION_IMAGE_MAX_BYTES,
    invalidTypeMessage: "Choose a JPG or PNG image.",
    oversizeMessage: "Notification images must be no larger than 1 MB.",
    onUploadProgress: onProgress,
  });
}

export async function fetchAdminModules(): Promise<AdminModule[]> {
  const { data } = await apiClient.get<AdminModule[]>("/admin/platform/modules");
  return data;
}

export async function fetchAdminCountries(): Promise<AdminCountry[]> {
  const { data } = await apiClient.get<AdminCountry[]>(
    "/admin/platform/countries",
  );
  return data;
}

export async function createAdminCountry(
  payload: AdminCountryPayload,
): Promise<AdminCountry> {
  const { data } = await apiClient.post<AdminCountry>(
    "/admin/platform/countries",
    payload,
  );
  return data;
}

export async function updateAdminCountry(
  id: number,
  payload: AdminCountryPayload,
): Promise<AdminCountry> {
  const { data } = await apiClient.put<AdminCountry>(
    `/admin/platform/countries/${id}`,
    payload,
  );
  return data;
}

export async function fetchAdminShippingProviders(): Promise<
  AdminShippingProvider[]
> {
  const { data } = await apiClient.get<AdminShippingProvider[]>(
    "/admin/platform/shipping-providers",
  );
  return data;
}

export async function updateAdminShippingProviders(
  providers: Pick<
    AdminShippingProvider,
    "provider" | "is_enabled" | "priority_order"
  >[],
): Promise<AdminShippingProvider[]> {
  const { data } = await apiClient.put<AdminShippingProvider[]>(
    "/admin/platform/shipping-providers",
    { providers },
  );
  return data;
}

export async function fetchAdminStaff(): Promise<AdminStaffDirectory> {
  const { data } = await apiClient.get<AdminStaffDirectory>(
    "/admin/platform/staff",
  );
  return data;
}

export async function createAdminStaffInvitation(payload: {
  email: string;
  first_name: string;
  last_name: string | null;
  permissions: AdminModulePermission[];
}): Promise<{ id: number; email: string; expires_at: string; detail: string }> {
  const { data } = await apiClient.post(
    "/admin/platform/invitations",
    payload,
  );
  return data;
}

export async function revokeAdminStaffInvitation(id: number): Promise<void> {
  await apiClient.delete(`/admin/platform/invitations/${id}`);
}

export async function resendAdminStaffInvitation(
  id: number,
): Promise<{ id: number; email: string; expires_at: string; detail: string }> {
  const { data } = await apiClient.post(
    `/admin/platform/invitations/${id}/resend`,
  );
  return data;
}

export async function updateAdminStaffPermissions(
  id: number,
  permissions: AdminModulePermission[],
): Promise<AdminModulePermission[]> {
  const { data } = await apiClient.put<AdminModulePermission[]>(
    `/admin/platform/staff/${id}/permissions`,
    { permissions },
  );
  return data;
}

export async function updateAdminStaffActivation(
  id: number,
  is_active: boolean,
): Promise<void> {
  await apiClient.patch(`/admin/platform/staff/${id}/activation`, {
    is_active,
  });
}

export async function fetchAdminActivity(
  limit = 50,
  offset = 0,
): Promise<AdminAuditLogPage> {
  const { data } = await apiClient.get<AdminAuditLogPage>(
    "/admin/platform/activity",
    { params: { limit, offset } },
  );
  return data;
}

export async function fetchAdminUserActivity(
  limit = 50,
  offset = 0,
): Promise<AdminUserActivityLogPage> {
  const { data } = await apiClient.get<AdminUserActivityLogPage>(
    "/admin/platform/activity/user-events",
    { params: { limit, offset } },
  );
  return data;
}

export async function acceptAdminStaffInvitation(
  token: string,
  password: string,
): Promise<{ detail: string }> {
  const { data } = await apiClient.post<{ detail: string }>(
    "/admin/platform/invitations/accept",
    { token, password },
  );
  return data;
}
