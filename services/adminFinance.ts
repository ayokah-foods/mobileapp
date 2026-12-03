import { apiClient } from "@/lib/api";

export interface FinancePage<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface FinanceParams {
  limit: number;
  offset: number;
  search?: string;
  status?: string;
  walletId?: number;
}

export interface PaymentTransaction {
  id: number;
  reference: string;
  gateway: string;
  gateway_reference: string | null;
  amount: number;
  currency: string;
  status: string;
  order_id: number | null;
  order_reference: string | null;
  user_id: number | null;
  customer_name: string | null;
  customer_email: string | null;
  created_at: string;
  updated_at: string;
}

export interface FinanceWallet {
  id: number;
  user_id: number;
  owner_name: string;
  owner_email: string;
  currency: string;
  balance: number;
  pending_balance: number;
  status: string;
  transactions_count: number;
  last_transaction_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WalletTransaction {
  id: number;
  wallet_id: number;
  user_id: number;
  owner_name: string;
  owner_email: string;
  currency: string;
  reference: string;
  type: string;
  status: string;
  amount: number;
  balance_before: number;
  balance_after: number;
  description: string | null;
  order_id: number | null;
  payment_gateway_ref: string | null;
  created_at: string;
}

export interface CommissionEntry {
  id: number;
  payout_request_id: number | null;
  payout_reference: string | null;
  payout_status: string | null;
  order_item_id: number;
  order_id: number;
  order_reference: string;
  item_title: string;
  seller_id: number;
  seller_name: string;
  shop_name: string | null;
  currency: string;
  gross_amount: number;
  commission_amount: number;
  created_at: string;
}

export interface PayoutRequest {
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

export interface PayoutLineItem {
  id: number;
  order_item_id: number;
  order_id: number;
  order_reference: string;
  item_title: string;
  item_status: string;
  shipping_transfer_id: number | null;
  gross_amount: number;
  commission_amount: number;
}

export interface PayoutRequestDetail extends PayoutRequest {
  owner_id: number;
  owner_name: string;
  owner_email: string;
  shop_id: number;
  processor_name: string | null;
  processed_by: number | null;
  bank_name: string | null;
  account_name: string | null;
  account_hint: string;
  account_number: string | null;
  bank_code: string | null;
  iban: string | null;
  routing_number: string | null;
  swift_bic: string | null;
  country_code: string | null;
  allowed_actions: ("paid" | "rejected")[];
  items: PayoutLineItem[];
}

export type FinanceKind =
  | "payment-transactions"
  | "wallets"
  | "wallet-transactions"
  | "commissions"
  | "payout-requests";

export type FinanceRow =
  | PaymentTransaction
  | FinanceWallet
  | WalletTransaction
  | CommissionEntry
  | PayoutRequest;

export async function fetchFinanceList<T>(
  kind: FinanceKind,
  params: FinanceParams,
) {
  const filters =
    kind === "commissions"
      ? { payout_status: params.status || undefined }
      : { status: params.status || undefined };
  const { data } = await apiClient.get<FinancePage<T>>(`/admin/finance/${kind}`, {
    params: {
      limit: params.limit,
      offset: params.offset,
      search: params.search || undefined,
      ...filters,
      wallet_id: params.walletId,
    },
  });
  return data;
}

export async function fetchPayoutRequest(id: number) {
  const { data } = await apiClient.get<PayoutRequestDetail>(
    `/admin/finance/payout-requests/${id}`,
  );
  return data;
}

export async function resolvePayoutRequest(
  id: number,
  action: "paid" | "rejected",
  note?: string,
) {
  await apiClient.post(`/admin/payouts/${id}/resolve`, {
    action,
    note: note || undefined,
  });
}
