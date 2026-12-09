import { apiClient } from "@/lib/api";

export type ContactTopic =
  | "order_support"
  | "seller_onboarding"
  | "rider_logistics"
  | "payments_refunds"
  | "partnership"
  | "general";

export interface SubmitContactPayload {
  name: string;
  email: string;
  phone?: string;
  topic: ContactTopic;
  order_reference?: string;
  subject: string;
  message: string;
}

export interface SubmitContactResponse {
  id?: string | number;
  ticket_reference?: string;
  message?: string;
}

export async function submitContactInquiry(
  payload: SubmitContactPayload
): Promise<SubmitContactResponse> {
  const { data } = await apiClient.post<SubmitContactResponse>(
    "/contact-us",
    payload
  );
  return data;
}
