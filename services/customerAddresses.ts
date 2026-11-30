import { apiClient } from "@/lib/api";
import type { GooglePlaceAddress } from "@/components/common/GooglePlaceAutocomplete";

export interface CustomerAddress {
  id: number;
  recipient_name: string | null;
  phone: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  country_code: string | null;
  postal_code: string | null;
  is_default: boolean;
}

export interface AddressContact {
  recipient_name: string;
  phone: string;
}

export async function fetchCustomerAddresses() {
  const { data } = await apiClient.get<CustomerAddress[]>(
    "/customer/addresses",
  );
  return data;
}

export async function createCustomerAddress(
  place: GooglePlaceAddress,
  contact: AddressContact,
  isDefault: boolean,
) {
  const { data } = await apiClient.post<CustomerAddress>(
    "/customer/addresses",
    { ...place, ...contact, is_default: isDefault },
  );
  return data;
}

export async function updateCustomerAddress(
  id: number,
  contact: AddressContact,
) {
  const { data } = await apiClient.patch<CustomerAddress>(
    `/customer/addresses/${id}`,
    contact,
  );
  return data;
}

export async function setDefaultCustomerAddress(id: number) {
  const { data } = await apiClient.post<CustomerAddress>(
    `/customer/addresses/${id}/default`,
  );
  return data;
}

export async function deleteCustomerAddress(id: number) {
  await apiClient.delete(`/customer/addresses/${id}`);
}
