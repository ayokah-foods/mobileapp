import { apiClient } from "@/lib/api";

export type ReportReasonCode =
  | "counterfeit_or_misleading"
  | "expired_or_unsafe_food"
  | "prohibited_or_restricted"
  | "wrong_category_or_pricing"
  | "offensive_or_inappropriate"
  | "suspected_scam_or_fraud"
  | "other";

export interface SubmitItemReportPayload {
  item_reference: string;
  item_url?: string;
  seller_name?: string;
  reason: ReportReasonCode;
  details: string;
  reporter_email?: string;
  evidence_image?: File | null;
}

export interface SubmitItemReportResponse {
  id?: string | number;
  reference_code?: string;
  message?: string;
}

export async function submitItemReport(
  payload: SubmitItemReportPayload
): Promise<SubmitItemReportResponse> {
  const formData = new FormData();
  formData.append("item_reference", payload.item_reference);
  formData.append("reason", payload.reason);
  formData.append("details", payload.details);

  if (payload.item_url) {
    formData.append("item_url", payload.item_url);
  }
  if (payload.seller_name) {
    formData.append("seller_name", payload.seller_name);
  }
  if (payload.reporter_email) {
    formData.append("reporter_email", payload.reporter_email);
  }
  if (payload.evidence_image) {
    formData.append("evidence_image", payload.evidence_image);
  }

  const { data } = await apiClient.post<SubmitItemReportResponse>(
    "/reports/items",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return data;
}
