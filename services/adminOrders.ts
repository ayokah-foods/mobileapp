import { apiClient } from "@/lib/api";

export type OrderStatus =
  | "pending"
  | "processing"
  | "paid"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "disputed";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

// "paid" is a payment status; it is not offered as an order status.
export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
  "disputed",
];
export const PAYMENT_STATUSES: PaymentStatus[] = [
  "pending",
  "paid",
  "failed",
  "refunded",
];

export interface AdminOrderRow {
  id: number;
  reference: string;
  created_at: string;
  customer_name: string | null;
  customer_email: string | null;
  currency: string;
  total_amount: number;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_gateway: string | null;
  order_type: "product" | "service";
  item_count: number;
}

export interface AdminOrderItem {
  id: number;
  title: string;
  sku: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  discount_amount: number;
  selected_attributes: Record<string, unknown> | null;
  image_url: string | null;
  status: string;
  shop_name: string | null;
}

export interface AdminOrderSeller {
  shop_id: number;
  shop_name: string;
  status: string;
  owner_id: number;
  owner_name: string | null;
  owner_email: string | null;
  phone: string | null;
  location: string | null;
  item_count: number;
  items_total: number;
}

export interface AdminOrderDetail extends AdminOrderRow {
  updated_at: string;
  paid_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  subtotal: number;
  shipping_fee: number;
  tax_amount: number;
  discount_amount: number;
  promo_code: string | null;
  payment_gateway_reference: string | null;
  customer: {
    user_id: number | null;
    name: string | null;
    email: string | null;
    phone: string | null;
  };
  shipping_address: Record<string, unknown>;
  fulfillment_method: string | null;
  shipping_breakdown: Record<string, unknown>[] | null;
  tracking_number: string | null;
  fulfillment_notes: string | null;
  items: AdminOrderItem[];
  sellers: AdminOrderSeller[];
}

export interface AdminOrderPage {
  items: AdminOrderRow[];
  total: number;
  limit: number;
  offset: number;
}

export async function fetchAdminOrders(params: {
  limit: number;
  offset: number;
  search?: string;
  status?: OrderStatus | "";
  payment_status?: PaymentStatus | "";
  user_id?: number;
  seller_id?: number;
}) {
  const { data } = await apiClient.get<AdminOrderPage>("/admin/orders", {
    params: {
      limit: params.limit,
      offset: params.offset,
      search: params.search || undefined,
      status: params.status || undefined,
      payment_status: params.payment_status || undefined,
      user_id: params.user_id,
      seller_id: params.seller_id,
    },
  });
  return data;
}

export async function fetchAdminOrder(id: number) {
  const { data } = await apiClient.get<AdminOrderDetail>(`/admin/orders/${id}`);
  return data;
}

export async function updateAdminOrder(
  id: number,
  payload: {
    status?: OrderStatus;
    payment_status?: PaymentStatus;
    note?: string;
    notify_customer: boolean;
  },
) {
  const { data } = await apiClient.patch<AdminOrderDetail>(
    `/admin/orders/${id}`,
    payload,
  );
  return data;
}
