import { apiClient } from "@/lib/api";

export type SellerTransactionSection =
  | "overview"
  | "sales"
  | "commissions"
  | "delivery"
  | "discounts"
  | "payouts";

export interface SellerTransactionSummary {
  currency: string;
  gross_item_sales: number;
  item_discounts: number;
  net_item_sales: number;
  delivery_fees_charged: number;
  recorded_commissions: number;
  completed_payouts: number;
  paid_orders: number;
}

export interface SellerTransactionRow {
  id: number;
  type: string;
  reference: string;
  title?: string | null;
  quantity?: number;
  unit_price?: number;
  gross_total?: number;
  discount_amount?: number;
  net_total?: number;
  promo_code?: string | null;
  amount?: number;
  currency: string;
  status: string;
  created_at: string;
}

export interface SellerTransactionReport {
  section: SellerTransactionSection;
  summaries: SellerTransactionSummary[];
  items: SellerTransactionRow[];
  total: number;
  limit: number;
  offset: number;
  commission_note: string;
}

export async function fetchSellerTransactionReport(
  section: SellerTransactionSection,
  offset = 0,
  signal?: AbortSignal,
): Promise<SellerTransactionReport> {
  const { data } = await apiClient.get<SellerTransactionReport>(
    "/shops/me/transactions",
    { params: { section, limit: 25, offset }, signal },
  );
  return data;
}
