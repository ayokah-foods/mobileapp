import { apiClient } from "@/lib/api";

export interface ShippingWalletTransaction {
  reference: string;
  kind: string;
  status: string;
  amount: number;
  balance_after: number;
  description: string;
  created_at: string;
}

export interface ShippingWalletTopUp {
  reference: string;
  amount: number;
  status: "pending" | "completed" | "failed";
  created_at: string;
}

export interface SellerShippingWallet {
  currency: "GBP";
  balance: number;
  available_earnings_gbp: number;
  transactions: ShippingWalletTransaction[];
  topups: ShippingWalletTopUp[];
}

export interface ShippingQuoteRequest {
  recipient_name: string;
  recipient_email: string;
  recipient_phone: string;
  destination: {
    address_line: string;
    city: string;
    state?: string;
    country: string;
    country_code: string;
    postal_code?: string;
    place_id: string;
  };
  parcel: {
    description: string;
    weight: number;
    weight_unit: "kg" | "g" | "lb" | "oz";
    length: number;
    width: number;
    height: number;
    size_unit: "cm" | "mm" | "m" | "in";
    declared_value: number;
  };
  external_reference?: string;
}

export interface ShippingQuote {
  id: number;
  reference: string;
  provider: string;
  external_reference: string | null;
  carrier_cost_gbp: number;
  service_fee_gbp: number;
  total_gbp: number;
  expected_delivery: string | null;
  origin: {
    name: string;
    address_line: string;
    city: string;
    state: string;
    country: string;
    postal_code: string;
  };
  destination: {
    recipient_name: string;
    recipient_email: string;
    recipient_phone: string;
    address_line: string;
    city: string;
    state?: string;
    country: string;
    postal_code?: string;
  };
  parcel: {
    description: string;
    weight: number;
    weight_unit: string;
    length: number;
    width: number;
    height: number;
    size_unit: string;
    declared_value: number;
  };
  status: string;
  expires_at: string;
}

export interface SellerShipment {
  id: number;
  reference: string;
  provider: string;
  external_reference: string | null;
  carrier_cost_gbp: number;
  service_fee_gbp: number;
  total_gbp: number;
  expected_delivery: string | null;
  origin: {
    name: string;
    address_line?: string;
    address?: string;
    city: string;
    state: string;
    country: string;
    country_code?: string;
    postal_code: string;
    phone: string;
    email: string;
  };
  destination: {
    recipient_name?: string;
    recipient_email?: string;
    recipient_phone?: string;
    address_line?: string;
    address?: string;
    city: string;
    state?: string;
    country: string;
    country_code?: string;
    postal_code?: string;
    phone?: string;
    email?: string;
  };
  parcel: {
    description: string;
    weight: number;
    weight_unit: string;
    length: number;
    width: number;
    height: number;
    size_unit: string;
    declared_value: number;
    currency: string;
  };
  status: string;
  tracking_number: string | null;
  tracking_url: string | null;
  label_url: string | null;
  failure_reason: string | null;
  admin_note: string | null;
  created_at: string;
  shop_name?: string;
  seller_email?: string;
}

export interface StripeShippingTopUp {
  reference: string;
  client_secret: string;
  publishable_key: string;
  payment_intent_id: string;
  amount: number;
  currency: string;
}

export interface AdminShippingSettings {
  fee_type: "flat" | "percentage";
  fee_value: number;
  currency: "GBP";
}

export interface AdminWalletActivityItem {
  reference: string;
  seller_email: string;
  shop_name: string | null;
  kind?: string;
  description?: string;
  balance_after?: number;
  amount: number;
  status: string;
  created_at: string;
}

export interface AdminWalletActivity {
  transactions: AdminWalletActivityItem[];
  topups: AdminWalletActivityItem[];
}

export async function fetchShippingWallet(): Promise<SellerShippingWallet> {
  const { data } = await apiClient.get<SellerShippingWallet>(
    "/shops/me/shipping-service/wallet",
  );
  return data;
}

export async function transferShippingEarnings(): Promise<{
  amount: number;
  currency: string;
}> {
  const { data } = await apiClient.post(
    "/shops/me/shipping-service/wallet/earnings-transfer",
  );
  return data;
}

export async function createShippingTopUp(
  amount: number,
): Promise<StripeShippingTopUp> {
  const { data } = await apiClient.post<StripeShippingTopUp>(
    "/shops/me/shipping-service/wallet/topups",
    { amount },
  );
  return data;
}

export async function confirmShippingTopUp(reference: string): Promise<{
  status: string;
  wallet_status: "pending" | "completed" | "failed";
  wallet?: SellerShippingWallet;
}> {
  const { data } = await apiClient.post(
    `/shops/me/shipping-service/wallet/topups/${encodeURIComponent(reference)}/confirm`,
  );
  return data;
}

export async function createShippingQuote(
  payload: ShippingQuoteRequest,
): Promise<ShippingQuote> {
  const { data } = await apiClient.post<ShippingQuote>(
    "/shops/me/shipping-service/quotes",
    payload,
  );
  return data;
}

export async function buyShippingQuote(
  quoteId: number,
): Promise<SellerShipment> {
  const { data } = await apiClient.post<SellerShipment>(
    `/shops/me/shipping-service/quotes/${quoteId}/buy`,
  );
  return data;
}

export async function fetchSellerShipments(): Promise<SellerShipment[]> {
  const { data } = await apiClient.get<{ items: SellerShipment[] }>(
    "/shops/me/shipping-service/shipments",
  );
  return data.items;
}

export async function fetchAdminShippingSettings(): Promise<AdminShippingSettings> {
  const { data } = await apiClient.get<AdminShippingSettings>(
    "/admin/shipping-service/settings",
  );
  return data;
}

export async function saveAdminShippingSettings(
  settings: Pick<AdminShippingSettings, "fee_type" | "fee_value">,
): Promise<AdminShippingSettings> {
  const { data } = await apiClient.put<AdminShippingSettings>(
    "/admin/shipping-service/settings",
    settings,
  );
  return data;
}

export async function fetchAdminShipments(
  status?: string,
): Promise<SellerShipment[]> {
  const { data } = await apiClient.get<{ items: SellerShipment[] }>(
    "/admin/shipping-service/shipments",
    { params: status ? { status } : undefined },
  );
  return data.items;
}

export async function fetchAdminWalletActivity(): Promise<AdminWalletActivity> {
  const { data } = await apiClient.get<AdminWalletActivity>(
    "/admin/shipping-service/wallet-activity",
  );
  return data;
}

export async function refundAdminShipment(
  shipmentId: number,
  note: string,
): Promise<void> {
  await apiClient.post(
    `/admin/shipping-service/shipments/${shipmentId}/refund`,
    { note },
  );
}

export async function resolveAdminShipment(
  shipmentId: number,
  payload: {
    action: "mark_booked" | "release_funds";
    note: string;
    tracking_number?: string;
    tracking_url?: string;
    label_url?: string;
  },
): Promise<void> {
  await apiClient.post(
    `/admin/shipping-service/shipments/${shipmentId}/resolve`,
    payload,
  );
}
