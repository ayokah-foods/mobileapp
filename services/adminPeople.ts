import { apiClient } from "@/lib/api";

export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ListParams {
  limit: number;
  offset: number;
  search?: string;
  filter?: string;
  channel?: string;
  sellerId?: number;
}

export interface CurrencyTotal {
  currency: string;
  total: number;
}

export interface CustomerRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  email_verified: boolean;
  email_verified_at: string | null;
  orders_count: number;
  created_at: string;
}

export interface ShopRow {
  id: number;
  owner_id: number;
  name: string;
  slug: string;
  owner_name: string;
  owner_email: string;
  status: string;
  shop_type: string;
  is_verified: boolean;
  city: string | null;
  country: string | null;
  self_fulfillment_enabled: boolean;
  listings_count: number;
  total_sales_count: number;
  average_rating: number;
  created_at: string;
}

export interface SellerProfileRow {
  id: number;
  owner_id: number;
  owner_name: string;
  owner_email: string;
  entity_type: string;
  business_name: string | null;
  shop_name: string | null;
  verification_status: string;
  payout_accounts_count: number;
  submitted_at: string | null;
  created_at: string;
}

export interface KycRow {
  id: number;
  owner_id: number;
  owner_name: string;
  owner_email: string;
  entity_type: string;
  verification_status: string;
  identity_type: string | null;
  identity_verified: boolean;
  has_identity_document: boolean;
  has_business_document: boolean;
  rejection_reason: string | null;
  submitted_at: string | null;
  verified_at: string | null;
}

export interface PayoutAccountRow {
  id: number;
  owner_id: number;
  owner_name: string;
  owner_email: string;
  shop_name: string | null;
  payout_method: string;
  bank_name: string;
  account_name: string;
  account_hint: string;
  currency: string;
  country_code: string | null;
  is_primary: boolean;
  is_verified: boolean;
  created_at: string;
}

export interface CustomerStats {
  orders_count: number;
  paid_orders_count: number;
  orders_by_status: Record<string, number>;
  total_spent: CurrencyTotal[];
  average_order_value: CurrencyTotal[];
  last_order_at: string | null;
  transactions_count: number;
  succeeded_total: CurrencyTotal[];
  refunded_total: CurrencyTotal[];
  failed_count: number;
}

export interface CustomerDetail extends CustomerRow {
  role: string;
  phone_verified: boolean;
  phone_verified_at: string | null;
  stats: CustomerStats;
}

export interface TransactionRow {
  id: number;
  reference: string;
  gateway: string;
  gateway_reference: string | null;
  amount: number;
  currency: string;
  status: string;
  order_id: number | null;
  created_at: string;
}

export interface SellerDetail {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  email_verified: boolean;
  email_verified_at: string | null;
  created_at: string;
  shops: { id: number; name: string; status: string; is_verified: boolean }[];
  verification_status: string | null;
  stats: {
    listings_count: number;
    active_listings_count: number;
    items_by_status: Record<string, number>;
    sales_total: CurrencyTotal[];
    refunded_total: CurrencyTotal[];
    cancelled_total: CurrencyTotal[];
    payouts_by_status: Record<string, number>;
    paid_out_total: CurrencyTotal[];
    pending_payout_total: CurrencyTotal[];
    shipments_count: number;
    shipping_wallet_balance: number | null;
    shipping_wallet_currency: string | null;
  };
}

export interface SellerListingRow {
  id: number;
  title: string;
  shop_name: string;
  status: string;
  regular_price: number;
  sales_price: number | null;
  currency: string;
  stock_quantity: number;
  created_at: string;
}

export interface SellerItemRow {
  id: number;
  order_id: number;
  order_number: string;
  title: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  currency: string;
  status: string;
  created_at: string;
}

export interface PayoutRequestRow {
  id: number;
  owner_id: number | null;
  owner_name: string | null;
  owner_email: string | null;
  reference: string;
  shop_name: string | null;
  currency: string;
  gross_amount: number;
  commission_amount: number;
  net_amount: number;
  status: string;
  admin_note: string | null;
  created_at: string;
  processed_at: string | null;
}

export interface ShipmentRow {
  id: number;
  reference: string;
  provider: string;
  status: string;
  tracking_number: string | null;
  total_gbp: number;
  expected_delivery: string | null;
  created_at: string;
}

export type ListEndpoint =
  | "customers"
  | "shops"
  | "seller-profiles"
  | "kyc"
  | "payout-accounts"
  | "payout-requests"
  | "items"
  | "services"
  | "shipments"
  | "returns"
  | "delivery-zones";

const FILTER_PARAM: Record<ListEndpoint, string> = {
  customers: "is_active",
  shops: "status",
  "seller-profiles": "verification_status",
  kyc: "verification_status",
  "payout-accounts": "is_verified",
  "payout-requests": "status",
  items: "status",
  services: "status",
  shipments: "status",
  returns: "status",
  "delivery-zones": "status",
};

export interface ItemRow {
  meta_status: string;
  pinterest_status: string;
  attention: string[];
  id: number;
  title: string;
  shop_name: string;
  owner_id: number;
  owner_name: string;
  status: string;
  regular_price: number;
  sales_price: number | null;
  currency: string;
  stock_quantity: number;
  created_at: string;
}

export interface ShipmentListRow extends ShipmentRow {
  owner_id: number;
  owner_name: string;
  shop_name: string | null;
}

export async function fetchPeople<T>(path: string, params: ListParams, filterParam?: string) {
  const { data } = await apiClient.get<Page<T>>(`/admin/people/${path}`, {
    params: {
      limit: params.limit,
      offset: params.offset,
      search: params.search || undefined,
      channel: params.channel || undefined,
      seller_id: params.sellerId,
      ...(filterParam && params.filter ? { [filterParam]: params.filter } : {}),
    },
  });
  return data;
}

export const fetchList = <T>(endpoint: ListEndpoint, params: ListParams) =>
  fetchPeople<T>(endpoint, params, FILTER_PARAM[endpoint]);

export async function fetchPeopleItem<T>(path: string) {
  const { data } = await apiClient.get<T>(`/admin/people/${path}`);
  return data;
}

export async function fetchSubPage<T>(
  path: string,
  params: { limit: number; offset: number; status?: string },
) {
  const { data } = await apiClient.get<Page<T>>(`/admin/people/${path}`, {
    params: {
      limit: params.limit,
      offset: params.offset,
      status: params.status || undefined,
    },
  });
  return data;
}

export async function fetchOwnerList<T>(
  endpoint: "kyc" | "payout-accounts",
  ownerId: number,
) {
  const { data } = await apiClient.get<Page<T>>(`/admin/people/${endpoint}`, {
    params: { owner_id: ownerId, limit: 20, offset: 0 },
  });
  return data;
}

export async function setUserActive(userId: number, isActive: boolean) {
  const { data } = await apiClient.patch<{
    is_active: boolean;
    email_verified_now: boolean;
  }>(`/admin/people/users/${userId}/status`, { is_active: isActive });
  return data;
}

export async function deleteUser(userId: number) {
  await apiClient.delete(`/admin/people/users/${userId}`);
}

export async function messageUser(
  userId: number,
  payload: { channel: "email" | "sms"; subject?: string; body: string },
) {
  await apiClient.post(`/admin/people/users/${userId}/message`, payload);
}

export async function setShopStatus(shopId: number, status: string) {
  await apiClient.patch(`/admin/people/shops/${shopId}/status`, { status });
}

export interface ItemOverview {
  total: number;
  active: number;
  draft: number;
  inactive: number;
  archived: number;
  out_of_stock: number;
  low_stock: number;
  never_ordered: number;
  total_views: number;
  units_sold: number;
  needs_attention: number;
}

export interface ItemInsights {
  summary: string;
  highlights: string[];
  actions: string[];
}

export async function fetchItemOverview(sellerId?: number) {
  const { data } = await apiClient.get<ItemOverview>("/admin/people/items/overview", {
    params: { seller_id: sellerId },
  });
  return data;
}

export async function generateItemInsights(sellerId?: number) {
  const { data } = await apiClient.post<ItemInsights>(
    "/admin/people/items/insights",
    null,
    { params: { seller_id: sellerId }, timeout: 60000 },
  );
  return data;
}

export type ItemChannel = "meta" | "pinterest" | "microsoft";

export interface ItemDetail {
  id: number;
  slug: string;
  title: string;
  status: string;
  shop_name: string;
  owner_id: number;
  owner_name: string;
  category: string | null;
  regular_price: number;
  sales_price: number | null;
  stock_quantity: number;
  views: number;
  image_count: number;
  created_at: string;
  units_sold: number;
  orders_count: number;
  revenue_gbp: number;
  last_sold_at: string | null;
  meta_status: string;
  pinterest_status: string;
  meta_error: string | null;
  pinterest_error: string | null;
  attention: string[];
  demand: { query: string; count: number }[];
}

export interface ItemAdvice {
  summary: string;
  diagnosis: string[];
  seller_actions: string[];
  email_subject: string;
  email_body: string;
}

export async function generateItemAdvice(itemId: number) {
  const { data } = await apiClient.post<ItemAdvice>(
    `/admin/people/items/${itemId}/advice`,
    null,
    { timeout: 60000 },
  );
  return data;
}

export async function syncItemChannel(
  itemId: number,
  channel: ItemChannel,
  enabled: boolean,
) {
  const { data } = await apiClient.post<ItemDetail>(
    `/admin/people/items/${itemId}/sync`,
    { channel, enabled },
    { timeout: 60000 },
  );
  return data;
}


export interface ReturnRow {
  id: number;
  reference: string;
  status: string;
  reason: string;
  quantity: number;
  item_title: string;
  order_id: number;
  order_reference: string;
  customer_id: number;
  customer_name: string;
  seller_id: number | null;
  seller_name: string | null;
  refund_amount: number;
  created_at: string;
}

export interface ReturnDetail extends ReturnRow {
  details: string | null;
  customer_email: string;
  shop_name: string | null;
  unit_price: number;
  currency: string;
  updated_at: string;
  allowed_actions: ReturnAction[];
}

export type ReturnAction = "approve" | "reject" | "receive" | "refund";

export async function actOnReturn(id: number, action: ReturnAction, note?: string) {
  const { data } = await apiClient.post<ReturnDetail>(
    `/admin/people/returns/${id}/action`,
    { action, note: note?.trim() || undefined },
  );
  return data;
}

export interface ShipmentDetail extends ShipmentListRow {
  external_reference: string | null;
  carrier_cost_gbp: number;
  service_fee_gbp: number;
  tracking_url: string | null;
  label_url: string | null;
  origin: Record<string, unknown>;
  destination: Record<string, unknown>;
  parcel: Record<string, unknown>;
  failure_reason: string | null;
  admin_note: string | null;
}

export async function updateShipmentTracking(
  id: number,
  payload: { tracking_number: string; tracking_url: string; label_url: string },
) {
  const { data } = await apiClient.patch<ShipmentDetail>(
    `/admin/people/shipments/${id}/tracking`,
    {
      tracking_number: payload.tracking_number.trim() || null,
      tracking_url: payload.tracking_url.trim() || null,
      label_url: payload.label_url.trim() || null,
    },
  );
  return data;
}

export interface ZoneRate {
  min_weight_kg: number;
  max_weight_kg: number | null;
  price_per_kg: number;
  estimated_min_days: number;
  estimated_max_days: number;
}

export interface ZoneRow {
  id: number;
  shop_id: number;
  shop_name: string;
  self_fulfillment_enabled: boolean;
  owner_id: number;
  owner_name: string;
  country_code: string;
  place_id: string | null;
  state: string | null;
  city: string | null;
  postal_code: string | null;
  currency: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  is_active: boolean;
  rates: ZoneRate[];
}

export type ZoneUpdatePayload = Pick<
  ZoneRow,
  | "country_code"
  | "place_id"
  | "state"
  | "city"
  | "postal_code"
  | "contact_name"
  | "contact_email"
  | "contact_phone"
  | "is_active"
  | "rates"
>;

export async function updateDeliveryZone(
  zoneId: number,
  payload: ZoneUpdatePayload,
): Promise<ZoneRow> {
  const { data } = await apiClient.patch<ZoneRow>(
    `/admin/people/delivery-zones/${zoneId}`,
    payload,
  );
  return data;
}

export async function setDeliveryZoneStatus(
  zoneId: number,
  isActive: boolean,
): Promise<ZoneRow> {
  const { data } = await apiClient.patch<ZoneRow>(
    `/admin/people/delivery-zones/${zoneId}/status`,
    { is_active: isActive },
  );
  return data;
}
