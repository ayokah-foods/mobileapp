import { apiClient } from "@/lib/api";
import type { RegistrationDeviceData } from "@/services/deviceData";

export interface RegisterUserPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  role: "seller";
  phone: string;
  referral_code?: string;
  device_data?: RegistrationDeviceData;
  accepted_terms: true;
}

interface RegisterUserResponse {
  message: string;
  user_id: number;
}

interface EmailPayload {
  email: string;
}

interface VerifyOtpPayload extends EmailPayload {
  otp: string;
}

interface VerifyOtpResponse {
  message: string;
  reset_token: string;
}

interface ResendOtpResponse {
  detail: string;
}

export async function registerSeller(
  payload: RegisterUserPayload,
): Promise<RegisterUserResponse> {
  const { data } = await apiClient.post<RegisterUserResponse>(
    "/auth/register",
    payload,
  );
  return data;
}

export async function verifyEmailOtp(
  payload: VerifyOtpPayload,
): Promise<VerifyOtpResponse> {
  const { data } = await apiClient.post<VerifyOtpResponse>(
    "/auth/verify-otp",
    payload,
  );
  return data;
}

export async function resendEmailOtp(
  payload: EmailPayload,
): Promise<ResendOtpResponse> {
  const { data } = await apiClient.post<ResendOtpResponse>(
    "/auth/resend-otp",
    payload,
  );
  return data;
}
