import { apiClient } from "@/lib/api";

export interface Country {
  id: number;
  name: string;
  code: string;
  iso3: string | null;
  dial_code: string;
  currency_code: string;
  flag: string | null;
  is_active: boolean;
  phone_digits: number;
  phone_placeholder: string | null;
}

interface CountriesResponse {
  status: "success";
  data: Country[];
}

export async function fetchCountries(): Promise<Country[]> {
  const { data } = await apiClient.get<CountriesResponse>("/countries");
  if (data.status !== "success" || !Array.isArray(data.data)) {
    throw new Error("The country list could not be loaded.");
  }
  return data.data;
}

export async function fetchDeviceCountryCode(): Promise<string | null> {
  const { data } = await apiClient.get<{ country_code: string | null }>(
    "/countries/device-country",
    { _skipCountryCodeFallback: true },
  );
  if (
    data.country_code !== null &&
    !/^[A-Z]{2}$/.test(data.country_code)
  ) {
    throw new Error("The device country response is invalid.");
  }
  return data.country_code;
}

export const FALLBACK_COUNTRY: Country = {
  id: 0,
  name: "Nigeria",
  code: "NG",
  iso3: "NGA",
  dial_code: "+234",
  currency_code: "NGN",
  flag: "🇳🇬",
  is_active: true,
  phone_digits: 10,
  phone_placeholder: "803 123 4567",
};
