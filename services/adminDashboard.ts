import { apiClient } from "@/lib/api";

export interface AdminDashboardMetrics {
  paid_orders: number;
  gmv: number;
  customer_spend: number;
  commission: number;
  refund_count: number;
  refund_amount: number;
  shipping_collected: number;
  pending_payout_count: number;
  pending_payout_amount: number;
  failed_payment_count: number;
  failed_payment_amount: number;
}

export interface AdminDashboardSummary {
  currency: string;
  metrics: AdminDashboardMetrics;
  shipping_service: {
    currency: string;
    booked_shipments: number;
    provider_cost: number;
    service_revenue: number;
    collected_total: number;
    booking_failures: number;
  };
  checkout_provider_cost: number;
  items_awaiting_moderation: number;
  users_by_role: Record<string, number>;
  orders_by_status: Record<string, number>;
  commission_rate: number;
  definitions: Record<string, string>;
}

export async function fetchAdminDashboardSummary() {
  const { data } = await apiClient.get<AdminDashboardSummary>(
    "/admin/dashboard/summary",
  );
  return data;
}
