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
