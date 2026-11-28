import { apiClient } from "@/lib/api";

export interface SellerFulfillmentRate {
  id?: number;
  min_weight_kg: number;
  max_weight_kg: number | null;
  price_per_kg: number;
  estimated_min_days: number;
  estimated_max_days: number;
}

export interface SellerFulfillmentZone {
  id?: number;
  country_code: string;
  state: string | null;
  city: string | null;
  postal_code: string | null;
  place_id: string | null;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  is_active: boolean;
  rates: SellerFulfillmentRate[];
}

export interface SellerFulfillmentConfig {
  enabled: boolean;
  currency: string;
  zones: SellerFulfillmentZone[];
}

export interface SellerFulfillmentConfigPayload {
  enabled: boolean;
  zones: SellerFulfillmentZone[];
}

export async function getSellerFulfillmentConfig(): Promise<SellerFulfillmentConfig> {
  const { data } = await apiClient.get<SellerFulfillmentConfig>(
    "/shops/me/storefront/fulfillment",
  );
  return data;
}

export async function saveSellerFulfillmentConfig(
  config: SellerFulfillmentConfigPayload,
): Promise<SellerFulfillmentConfig> {
  const { data } = await apiClient.put<SellerFulfillmentConfig>(
    "/shops/me/storefront/fulfillment",
    { enabled: config.enabled, zones: config.zones },
  );
  return data;
}
