import { apiClient } from "@/lib/api";

export interface PayoutBalanceLine {
  currency: string;
  gross: number;
  commission: number;
  net: number;
  items: number;
}

export interface PayoutBalance {
  commission_rate: number;
  available: PayoutBalanceLine[];
  pending: { currency: string; net: number }[];
  has_payout_account: boolean;
}

export interface PayoutRequest {
  id: number;
  reference: string;
  currency: string;
  gross_amount: number;
  commission_amount: number;
  net_amount: number;
  status: "pending" | "paid" | "rejected";
  admin_note: string | null;
  created_at: string;
  processed_at: string | null;
  bank_name: string | null;
  account_last4: string;
}

export async function fetchPayoutBalance(
  signal?: AbortSignal,
): Promise<PayoutBalance> {
  const { data } = await apiClient.get<PayoutBalance>(
    "/shops/me/payouts/balance",
    { signal },
  );
  return data;
}

export async function fetchPayoutRequests(
  signal?: AbortSignal,
): Promise<PayoutRequest[]> {
  const { data } = await apiClient.get<{ items: PayoutRequest[] }>(
    "/shops/me/payouts",
    { params: { limit: 10 }, signal },
  );
  return data.items;
}

export async function requestWithdrawal(
  currency: string,
): Promise<PayoutRequest> {
  const { data } = await apiClient.post<PayoutRequest>("/shops/me/payouts", {
    currency,
  });
  return data;
}
