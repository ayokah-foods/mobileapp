import { apiClient } from "@/lib/api";

export interface SellerReportCurrencyRevenue {
  currency: string;
  amount: number;
}

export interface SellerReportStats {
  orders_current_period: number;
  orders_previous_period: number;
  units_sold_current_period: number;
  units_sold_previous_period: number;
  revenue_current_period: SellerReportCurrencyRevenue[];
  revenue_previous_period: SellerReportCurrencyRevenue[];
  reviews_last_30_days: number;
  average_rating_last_30_days: number | null;
}

export interface SellerReportCategoryPerformance {
  category_name: string;
  orders_current_period: number;
  units_sold_current_period: number;
  units_sold_previous_period: number;
}

export interface SellerReportSearchSignal {
  query: string;
  search_count: number;
  category_name: string;
  period_days: number;
}

export interface SellerReportPriceComparison {
  listing_id: number;
  listing_title: string;
  category_name: string;
  currency: string;
  current_price: number;
  competitor_median_price: number;
  comparable_listing_count: number;
  position: "above" | "near" | "below";
}

export interface SellerReportRecommendation {
  title: string;
  action: string;
  evidence: string[];
}

export interface SellerReportCardData {
  report_version: number;
  report_period: "weekly" | "monthly";
  generated_at: string;
  period_start: string;
  period_end: string;
  summary: string;
  stats: SellerReportStats;
  category_performance: SellerReportCategoryPerformance[];
  search_signals: SellerReportSearchSignal[];
  price_comparisons: SellerReportPriceComparison[];
  recommendations: SellerReportRecommendation[];
}

export interface SellerReportHistoryItem {
  report_id: number | null;
  report_period: "weekly" | "monthly";
  generated_at: string;
  summary: string;
  orders_current_period: number;
  revenue_current_period: SellerReportCurrencyRevenue[];
  is_latest: boolean;
}

export interface SellerReportAvailability {
  report: SellerReportCardData | null;
  next_available_at: string | null;
  reports: SellerReportHistoryItem[];
}

export async function fetchSellerReportAvailability(
  signal?: AbortSignal,
): Promise<SellerReportAvailability> {
  const { data } = await apiClient.get<SellerReportAvailability>(
    "/shops/me/report-card",
    { signal },
  );
  return data;
}

export async function generateSellerReport(
  reportPeriod: "weekly" | "monthly",
): Promise<SellerReportCardData> {
  const { data } = await apiClient.post<SellerReportCardData>(
    "/shops/me/report-card",
    { report_period: reportPeriod },
  );
  return data;
}

export async function fetchSellerReportHistoryItem(
  reportId: number,
): Promise<SellerReportCardData> {
  const { data } = await apiClient.get<SellerReportCardData>(
    `/shops/me/report-card/history/${reportId}`,
  );
  return data;
}

export async function emailSellerReport(): Promise<void> {
  await apiClient.post("/shops/me/report-card/email");
}

export async function downloadSellerReport(): Promise<Blob> {
  const { data } = await apiClient.get<Blob>(
    "/shops/me/report-card/download",
    { responseType: "blob" },
  );
  return data;
}
