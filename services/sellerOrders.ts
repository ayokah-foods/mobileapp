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
  fulfillment_method: "seller_self_fulfillment" | "pickup" | "unavailable";
  can_update: boolean;
  shipping_fee: number | null;
  customer_name: string | null;
  customer_phone: string | null;
  shipping_address: Record<string, string | null>;
  items: SellerOrderItem[];
}

export interface SellerOrderPage {
  items: SellerOrder[];
  total: number;
  limit: number;
  offset: number;
}

export async function fetchSellerOrders(offset: number, signal?: AbortSignal) {
  const { data } = await apiClient.get<SellerOrderPage>("/shops/me/orders", {
    params: { limit: 20, offset },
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
