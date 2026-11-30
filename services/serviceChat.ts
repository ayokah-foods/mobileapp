import { Capacitor } from "@capacitor/core";
import { apiClient } from "@/lib/api";
import { getAccessToken } from "@/services/authSession";

export const serviceChatEnabled =
  process.env.NEXT_PUBLIC_SERVICE_CHAT_ENABLED === "true";

export interface ServiceConversation {
  id: string;
  listing_id: number | null;
  listing_title: string;
  customer_name: string;
  created_at: string;
  updated_at: string;
  last_message_position: number;
  closed_at?: string | null;
}

export interface ServiceMessage {
  id: string;
  conversation_id: string;
  sender: "customer" | "seller";
  position: number;
  client_message_id: string;
  body: string;
  created_at: string;
  attachment?: { filename: string; media_type: string; size: number } | null;
  kind?: "text" | "price_offer" | "price_accepted" | "price_declined" | "booking_created" | "booking_cancelled" | "payment_received" | "booking_completed" | "booking_refunded";
  payload?: Record<string, unknown> | null;
}

export interface ServiceQuote {
  id: string;
  amount: string;
  currency: string;
  note: string | null;
  status: "offered" | "accepted" | "declined" | "superseded";
  created_at: string;
  responded_at: string | null;
}

export interface ServiceBooking {
  id: string;
  quote_id: string | null;
  scheduled_at: string;
  expected_delivery_at: string | null;
  note: string | null;
  amount: string;
  currency: string;
  status: string;
  created_at: string;
}

export interface ServiceDeal {
  quote: ServiceQuote | null;
  booking: ServiceBooking | null;
}

export interface ServiceBookingPayment {
  client_secret: string;
  publishable_key: string;
  payment_intent_id: string;
  amount: string;
  currency: string;
}

interface StartResult {
  conversation?: ServiceConversation;
  guest_token?: string;
  recovery_id?: string;
  verification_required?: boolean;
}

const guestKey = (id: string) => `service-chat-guest:${id}`;
const listingKey = (id: number) => `service-chat-listing:${id}`;

export function savedGuestConversationIds(): string[] {
  const ids = new Set<string>();
  for (let index = 0; index < window.localStorage.length; index++) {
    const key = window.localStorage.key(index);
    if (key?.startsWith("service-chat-listing:")) {
      const id = window.localStorage.getItem(key);
      if (id) ids.add(id);
    }
  }
  return [...ids];
}

async function guestToken(id: string): Promise<string | null> {
  if (!Capacitor.isNativePlatform()) return null;
  const { SecureStorage } = await import("@aparajita/capacitor-secure-storage");
  const value = await SecureStorage.get(guestKey(id));
  if (value === null) return null;
  if (typeof value !== "string") throw new Error("Invalid saved chat credential.");
  return value;
}

async function saveGuest(id: string, listingId: number, token?: string) {
  if (Capacitor.isNativePlatform() && token) {
    const { SecureStorage } = await import("@aparajita/capacitor-secure-storage");
    await SecureStorage.set(guestKey(id), token);
  }
  window.localStorage.setItem(listingKey(listingId), id);
}

export async function chatHeaders(id: string) {
  const token = await guestToken(id);
  return token ? { "X-Chat-Token": token } : undefined;
}

export async function startServiceChat(contact: {
  listing_id: number;
  name: string;
  email: string;
  phone: string;
}): Promise<StartResult> {
  const previous = window.localStorage.getItem(listingKey(contact.listing_id));
  const { data } = await apiClient.post<StartResult>(
    "/service-chat/conversations",
    contact,
    { headers: previous ? await chatHeaders(previous) : undefined },
  );
  if (data.conversation) {
    await saveGuest(data.conversation.id, contact.listing_id, data.guest_token);
  }
  return data;
}


export async function verifyServiceChat(
  listingId: number,
  recoveryId: string,
  email: string,
  code: string,
) {
  const { data } = await apiClient.post<{
    conversation_id: string;
    guest_token?: string;
  }>("/service-chat/conversations/recovery/verify", {
    recovery_id: recoveryId,
    email,
    code,
  });
  await saveGuest(data.conversation_id, listingId, data.guest_token);
  return data.conversation_id;
}

export async function getServiceConversation(id: string) {
  const { data } = await apiClient.get<ServiceConversation>(
    `/service-chat/conversations/${encodeURIComponent(id)}`,
    { headers: await chatHeaders(id) },
  );
  return data;
}

export async function listServiceConversations(offset = 0) {
  const { data } = await apiClient.get<ServiceConversation[]>(
    "/service-chat/conversations",
    { params: { limit: 20, offset } },
  );
  return data;
}

export async function sendServiceMessage(id: string, body: string, messageId: string) {
  const { data } = await apiClient.post<ServiceMessage>(
    `/service-chat/conversations/${encodeURIComponent(id)}/messages`,
    { body, client_message_id: messageId },
    { headers: await chatHeaders(id) },
  );
  return data;
}

export async function sendServiceAttachment(id: string, file: File, body: string, messageId: string) {
  const form = new FormData();
  form.set("file", file);
  form.set("body", body);
  form.set("client_message_id", messageId);
  const { data } = await apiClient.post<ServiceMessage>(
    `/service-chat/conversations/${encodeURIComponent(id)}/messages/attachments`,
    form,
    { headers: await chatHeaders(id), timeout: 300000 },
  );
  return data;
}

export async function getServiceAttachment(id: string, messageId: string) {
  const { data } = await apiClient.get<Blob>(
    `/service-chat/conversations/${encodeURIComponent(id)}/messages/${encodeURIComponent(messageId)}/attachment`,
    { headers: await chatHeaders(id), responseType: "blob", timeout: 300000 },
  );
  return data;
}

export async function openServiceChatSocket(id: string, after: number) {
  const url = new URL(
    `${apiClient.defaults.baseURL}/service-chat/conversations/${encodeURIComponent(id)}/ws`,
  );
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  const accessToken = await getAccessToken();
  const token = await guestToken(id);
  const socket = new WebSocket(url);
  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({
      after,
      ...(accessToken ? { access_token: accessToken } : {}),
      ...(token ? { guest_token: token } : {}),
    }));
  }, { once: true });
  return socket;
}

const dealPath = (id: string) => `/service-chat/conversations/${encodeURIComponent(id)}`;

export async function getServiceDeal(id: string) {
  const { data } = await apiClient.get<ServiceDeal>(`${dealPath(id)}/deal`, { headers: await chatHeaders(id) });
  return data;
}

export async function offerServiceQuote(id: string, amount: number, note: string) {
  const { data } = await apiClient.post<ServiceQuote>(`${dealPath(id)}/quotes`, { amount, note: note.trim() || null }, { headers: await chatHeaders(id) });
  return data;
}

export async function respondToServiceQuote(id: string, quoteId: string, decision: "accept" | "decline") {
  const { data } = await apiClient.post<ServiceQuote>(`${dealPath(id)}/quotes/${encodeURIComponent(quoteId)}/${decision}`, undefined, { headers: await chatHeaders(id) });
  return data;
}

export async function createServiceBooking(id: string, booking: { scheduled_at: string; expected_delivery_at: string; note: string }) {
  const { data } = await apiClient.post<ServiceBooking>(`${dealPath(id)}/bookings`, { ...booking, note: booking.note.trim() || null }, { headers: await chatHeaders(id) });
  return data;
}

export async function cancelServiceBooking(id: string, bookingId: string) {
  const { data } = await apiClient.post<ServiceBooking>(`${dealPath(id)}/bookings/${encodeURIComponent(bookingId)}/cancel`, undefined, { headers: await chatHeaders(id) });
  return data;
}

export async function startServiceBookingPayment(id: string, bookingId: string) {
  const { data } = await apiClient.post<ServiceBookingPayment>(`${dealPath(id)}/bookings/${encodeURIComponent(bookingId)}/payment`, undefined, { headers: await chatHeaders(id) });
  return data;
}

export async function confirmServiceBookingPayment(id: string, bookingId: string, paymentIntentId: string) {
  const { data } = await apiClient.post<ServiceBooking>(`${dealPath(id)}/bookings/${encodeURIComponent(bookingId)}/payment/confirm`, { payment_intent_id: paymentIntentId }, { headers: await chatHeaders(id) });
  return data;
}
