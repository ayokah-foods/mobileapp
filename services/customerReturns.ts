import { apiClient } from "@/lib/api";

export const RETURN_REASONS = [
  { value: "damaged", label: "Arrived damaged" },
  { value: "wrong_item", label: "Wrong item received" },
  { value: "not_as_described", label: "Not as described" },
  { value: "no_longer_needed", label: "No longer needed" },
  { value: "other", label: "Something else" },
] as const;

export type ReturnReason = (typeof RETURN_REASONS)[number]["value"];

export interface ReturnItemSummary {
  order_item_id: number;
  order_reference: string;
  title: string;
  image_url: string | null;
  unit_price: number;
  currency: string;
}

export interface EligibleReturnItem extends ReturnItemSummary {
  delivered_at: string | null;
  returnable_quantity: number;
  return_by: string;
}

export interface CustomerReturn {
  id: number;
  reference: string;
  status: string;
  reason: ReturnReason;
  details: string | null;
  quantity: number;
  created_at: string;
  updated_at: string;
  item: ReturnItemSummary;
}

export interface CustomerReturnPage {
  items: CustomerReturn[];
  total: number;
  limit: number;
  offset: number;
}

export const CUSTOMER_RETURNS_PAGE_SIZE = 10;

export async function fetchEligibleReturnItems(signal?: AbortSignal) {
  const { data } = await apiClient.get<EligibleReturnItem[]>(
    "/customer/returns/eligible",
    { signal },
  );
  return data;
}

export async function fetchCustomerReturns(
  offset: number,
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<CustomerReturnPage>(
    "/customer/returns",
    {
      params: { limit: CUSTOMER_RETURNS_PAGE_SIZE, offset },
      signal,
    },
  );
  return data;
}

export async function createCustomerReturn(payload: {
  order_item_id: number;
  quantity: number;
  reason: ReturnReason;
  details?: string;
}) {
  const { data } = await apiClient.post<CustomerReturn>(
    "/customer/returns",
    payload,
  );
  return data;
}

export async function cancelCustomerReturn(id: number) {
  const { data } = await apiClient.post<CustomerReturn>(
    `/customer/returns/${id}/cancel`,
  );
  return data;
}
