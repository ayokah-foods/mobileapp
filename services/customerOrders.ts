import { apiClient } from "@/lib/api";

export interface CustomerOrderItem {
  id: number;
  listing_id: number | null;
  title: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  selected_attributes: Record<string, unknown> | null;
  image_url: string | null;
  status: string;
  awaiting_review: boolean;
}

export interface CustomerOrderStep {
  key: string;
  label: string;
  at: string | null;
  done: boolean;
}

export interface CustomerOrder {
  id: number;
  reference: string;
  created_at: string;
  currency: string;
  status: string;
  payment_status: string;
  subtotal: number;
  shipping_fee: number;
  discount_amount: number;
  total_amount: number;
  tracking_number: string | null;
  order_type: "product" | "service";
  can_refund: boolean;
  refund_deadline: string | null;
  shipping_address: Record<string, string | null>;
  steps: CustomerOrderStep[];
  items: CustomerOrderItem[];
}

export interface CustomerOrderPage {
  items: CustomerOrder[];
  total: number;
  limit: number;
  offset: number;
}

export interface CustomerOrderSummary {
  total_orders: number;
  active_orders: number;
  delivered_orders: number;
  awaiting_review_orders: number;
  total_spent: { currency: string; amount: number }[];
}

export const CUSTOMER_ORDERS_PAGE_SIZE = 10;

export async function fetchCustomerOrderSummary(signal?: AbortSignal) {
  const { data } = await apiClient.get<CustomerOrderSummary>(
    "/customer/orders/summary",
    { signal },
  );
  return data;
}

export async function fetchCustomerOrders(
  offset: number,
  status?: string,
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<CustomerOrderPage>("/customer/orders", {
    params: { limit: CUSTOMER_ORDERS_PAGE_SIZE, offset, status },
    signal,
  });
  return data;
}

export async function trackCustomerOrder(
  reference: string,
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<CustomerOrder>(
    `/customer/orders/track/${encodeURIComponent(reference.trim())}`,
    { signal },
  );
  return data;
}

export async function refundServiceOrder(id: number) {
  const { data } = await apiClient.post<CustomerOrder>(
    `/customer/orders/${id}/refund`,
  );
  return data;
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(amount);
  } catch (error) {
    if (error instanceof RangeError) return `${currency} ${amount.toFixed(2)}`;
    throw error;
  }
}
