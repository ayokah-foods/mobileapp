import { apiClient } from "@/lib/api";

export interface SellerOrderItem {
  id: number;
  title: string;
  sku: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  selected_attributes: Record<string, unknown> | null;
  image_url: string | null;
  status: string;
}

export interface SellerOrder {
  id: number;
  reference: string;
  created_at: string;
  currency: string;
  status: string;
  fulfillment_method: "seller_self_fulfillment" | "pickup" | "service" | "unavailable";
  order_type?: "product" | "service";
  can_update: boolean;
  shipping_fee: number | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email?: string | null;
  shipping_address: Record<string, string | null>;
  items: SellerOrderItem[];
}

export interface SellerOrderPage {
  items: SellerOrder[];
  total: number;
  limit: number;
  offset: number;
}

export interface SellerOrderSummary {
  order_count: number;
  sold_orders: number;
  pending_orders: number;
  processing_orders: number;
  shipped_orders: number;
  delivered_orders: number;
  cancelled_orders: number;
  refunded_orders: number;
  refunded_units: number;
  currencies: {
    currency: string;
    order_item_value: number;
    sold_item_value: number;
    pending_item_value: number;
    processing_item_value: number;
    shipped_item_value: number;
    delivered_item_value: number;
    cancelled_item_value: number;
    refunded_item_value: number;
  }[];
}

export async function fetchSellerOrderSummary(signal?: AbortSignal) {
  const { data } = await apiClient.get<SellerOrderSummary>("/shops/me/orders/summary", { signal });
  return data;
}

export async function fetchSellerOrders(offset: number, signal?: AbortSignal) {
  const { data } = await apiClient.get<SellerOrderPage>("/shops/me/orders", {
    params: { limit: 10, offset },
    signal,
  });
  return data;
}

export async function fetchSellerOrder(id: number, signal?: AbortSignal) {
  const { data } = await apiClient.get<SellerOrder>(`/shops/me/orders/${id}`, { signal });
  return data;
}

export async function sendOrderConfirmationCode(id: number) {
  await apiClient.post(`/shops/me/orders/${id}/confirmation-code`);
}

export async function updateOrderShippingStatus(
  id: number,
  status: "shipped" | "delivered",
  code?: string,
) {
  const { data } = await apiClient.patch<SellerOrder>(
    `/shops/me/orders/${id}/shipping-status`,
    { status, code },
  );
  return data;
}
