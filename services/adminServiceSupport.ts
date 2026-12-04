import { apiClient } from "@/lib/api";

export interface AdminServicePage<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ServiceSupportParams {
  limit: number;
  offset: number;
  search?: string;
  status?: string;
}

export interface AdminServiceBooking {
  id: string;
  conversation_id: string;
  quote_id: string | null;
  listing_title: string;
  shop_name: string | null;
  seller_name: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  scheduled_at: string;
  expected_delivery_at: string | null;
  note: string | null;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
  approved_at: string | null;
  completed_at: string | null;
  order_id: number | null;
  order_reference: string | null;
  order_status: string | null;
}

export interface AdminServiceQuote {
  id: string;
  conversation_id: string;
  listing_title: string;
  shop_name: string | null;
  seller_name: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  amount: number;
  currency: string;
  note: string | null;
  status: string;
  created_at: string;
  responded_at: string | null;
}

export interface AdminServiceConversation {
  id: string;
  listing_id: number | null;
  listing_title: string;
  shop_id: number | null;
  shop_name: string | null;
  seller_name: string | null;
  customer_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  status: "open" | "closed" | "expired";
  last_message_position: number;
  last_message: string | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
}

export interface AdminServiceMessage {
  id: string;
  sender: string;
  position: number;
  body: string;
  kind: string;
  created_at: string;
  attachment_filename: string | null;
  attachment_media_type: string | null;
  attachment_size: number | null;
}

export interface AdminServiceConversationDetail extends AdminServiceConversation {
  messages: AdminServiceMessage[];
}

export interface AdminServiceRecovery {
  conversation_id: string;
  listing_title: string;
  shop_name: string | null;
  customer_name: string;
  customer_email: string;
  requested_at: string;
  expires_at: string;
  next_delivery_at: string;
  delivery_attempts: number;
  verification_attempts: number;
  delivered_at: string | null;
  status: "pending" | "delivered" | "expired";
  retryable: boolean;
}

export async function fetchAdminServiceBookings(params: ServiceSupportParams) {
  const { data } = await apiClient.get<AdminServicePage<AdminServiceBooking>>(
    "/admin/service-support/bookings",
    { params },
  );
  return data;
}

export async function fetchAdminServiceQuotes(params: ServiceSupportParams) {
  const { data } = await apiClient.get<AdminServicePage<AdminServiceQuote>>(
    "/admin/service-support/quotes",
    { params },
  );
  return data;
}

export async function fetchAdminServiceConversations(
  params: ServiceSupportParams,
) {
  const { data } = await apiClient.get<
    AdminServicePage<AdminServiceConversation>
  >("/admin/service-support/conversations", { params });
  return data;
}

export async function fetchAdminServiceConversation(id: string) {
  const { data } = await apiClient.get<AdminServiceConversationDetail>(
    `/admin/service-support/conversations/${id}`,
  );
  return data;
}

export async function updateAdminServiceConversation(
  id: string,
  isClosed: boolean,
) {
  const { data } = await apiClient.patch<AdminServiceConversationDetail>(
    `/admin/service-support/conversations/${id}/status`,
    { is_closed: isClosed },
  );
  return data;
}

export async function fetchAdminServiceRecoveries(params: ServiceSupportParams) {
  const { data } = await apiClient.get<AdminServicePage<AdminServiceRecovery>>(
    "/admin/service-support/recoveries",
    { params },
  );
  return data;
}

export async function retryAdminServiceRecovery(conversationId: string) {
  const { data } = await apiClient.post<AdminServiceRecovery>(
    `/admin/service-support/recoveries/${conversationId}/retry`,
  );
  return data;
}
