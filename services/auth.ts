import { apiClient } from "@/lib/api";
import type { AuthSession } from "@/services/authSession";
import type { RegistrationDeviceData } from "@/services/deviceData";

export interface RegisterUserPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  role: "seller";
  phone: string;
  country_code: string;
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

interface VerifyRegistrationOtpPayload extends EmailPayload {
  otp: string;
}

interface ResendOtpResponse {
  detail: string;
}

interface PasswordResetOtpResponse {
  detail: string;
}

interface PasswordResetVerificationResponse {
  message: string;
  reset_token: string;
}

export interface LinkedInOAuthConfig {
  client_id: string;
  redirect_uri: string;
  authorization_endpoint: string;
  scope: string;
}

export interface GoogleOAuthConfig {
  client_id: string;
  redirect_uri: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface OAuthRegistrationPhone {
  phone: string;
  country_iso: string;
  accepted_terms: boolean;
}

export interface LoginResponse extends AuthSession {
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    has_kyc_completed: boolean;
    has_payout_info: boolean;
    verification_status: string | null;
  };
}

export interface UserAccountProfile {
  first_name: string;
  last_name: string | null;
  email: string;
  phone: string | null;
  email_verified_at: string | null;
  phone_verified_at: string | null;
  country_code: string | null;
}

export interface UserAccountProfilePayload {
  first_name: string;
  last_name: string | null;
  phone: string | null;
}

export async function getUserAccountProfile(): Promise<UserAccountProfile> {
  const { data } =
    await apiClient.get<UserAccountProfile>("/auth/profile");
  return data;
}

export async function updateUserAccountProfile(
  payload: UserAccountProfilePayload,
): Promise<UserAccountProfile> {
  const { data } = await apiClient.put<UserAccountProfile>(
    "/auth/profile",
    payload,
  );
  return data;
}

export async function changeAccountPassword(
  currentPassword: string,
  newPassword: string,
  verificationToken: string,
): Promise<{ detail: string }> {
  const { data } = await apiClient.post<{ detail: string }>(
    "/auth/change-password",
    {
      current_password: currentPassword,
      new_password: newPassword,
      verification_token: verificationToken,
    },
  );
  return data;
}

export async function requestPasswordChangeOtp(): Promise<{
  detail: string;
}> {
  const { data } = await apiClient.post<{ detail: string }>(
    "/auth/request-password-change-otp",
  );
  return data;
}

export async function verifyPasswordChangeOtp(
  email: string,
  otp: string,
): Promise<{ message: string; verification_token: string }> {
  const { data } = await apiClient.post<{
    message: string;
    verification_token: string;
  }>("/auth/verify-otp", {
    email,
    otp,
    purpose: "password_change",
  });
  return data;
}

export async function requestPayoutChangeOtp(): Promise<{ detail: string }> {
  const { data } = await apiClient.post<{ detail: string }>(
    "/auth/request-payout-change-otp",
  );
  return data;
}

export async function verifyPayoutChangeOtp(
  email: string,
  otp: string,
): Promise<{ message: string; verification_token: string }> {
  const { data } = await apiClient.post<{
    message: string;
    verification_token: string;
  }>("/auth/verify-otp", {
    email,
    otp,
    purpose: "payout_change",
  });
  return data;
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

export async function verifySellerRegistrationOtp(
  payload: VerifyRegistrationOtpPayload,
): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>(
    "/auth/verify-otp",
    { ...payload, purpose: "registration" },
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

export async function requestPasswordResetOtp(
  payload: EmailPayload,
): Promise<PasswordResetOtpResponse> {
  const { data } = await apiClient.post<PasswordResetOtpResponse>(
    "/auth/forgot-password",
    payload,
  );
  return data;
}

export async function verifyPasswordResetOtp(
  payload: VerifyRegistrationOtpPayload,
): Promise<PasswordResetVerificationResponse> {
  const { data } = await apiClient.post<PasswordResetVerificationResponse>(
    "/auth/verify-otp",
    { ...payload, purpose: "password_reset" },
  );
  return data;
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<{ detail: string }> {
  const { data } = await apiClient.post<{ detail: string }>(
    "/auth/reset-password",
    { token, new_password: newPassword },
  );
  return data;
}

export async function loginSeller(
  credentials: LoginCredentials,
): Promise<LoginResponse> {
  const body = new URLSearchParams();
  body.set("email", credentials.email);
  body.set("password", credentials.password);

  const { data } = await apiClient.post<LoginResponse>(
    "/auth/login",
    body,
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    },
  );
  return data;
}

export async function refreshLoginSession(
  refreshToken: string,
): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>(
    "/auth/refresh-token",
    { refresh_token: refreshToken },
  );
  return data;
}

export async function getCurrentAuthSession(): Promise<LoginResponse> {
  const { data } = await apiClient.get<LoginResponse>("/auth/session");
  return data;
}

export async function becomeSeller(): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>("/auth/become-seller");
  return data;
}

export async function logout(): Promise<void> {
  await apiClient.post("/auth/logout");
}

export async function getLinkedInOAuthConfig(): Promise<LinkedInOAuthConfig> {
  const { data } = await apiClient.get<LinkedInOAuthConfig>(
    "/auth/linkedin/config",
  );
  return data;
}

export async function loginWithLinkedIn(
  code: string,
  registrationPhone?: OAuthRegistrationPhone,
): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>("/auth/linkedin", {
    code,
    role: "customer",
    ...registrationPhone,
  });
  return data;
}

export async function getGoogleOAuthConfig(): Promise<GoogleOAuthConfig> {
  const { data } = await apiClient.get<GoogleOAuthConfig>("/auth/google/config");
  return data;
}

export async function loginWithGoogle(
  token: string,
  registrationPhone?: OAuthRegistrationPhone,
): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>("/auth/google", {
    token,
    role: "customer",
    ...registrationPhone,
  });
  return data;
}

export async function loginWithGoogleCode(
  code: string,
  codeVerifier: string,
  nonce: string,
  registrationPhone?: OAuthRegistrationPhone,
): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>("/auth/google", {
    code,
    code_verifier: codeVerifier,
    nonce,
    role: "customer",
    ...registrationPhone,
  });
  return data;
}

export async function requestAccountDeleteOtp(): Promise<{ detail: string }> {
  const { data } = await apiClient.post<{ detail: string }>(
    "/auth/request-account-delete-otp",
  );
  return data;
}

export async function verifyAccountDeleteOtp(
  email: string,
  otp: string,
): Promise<{ message: string; verification_token: string }> {
  const { data } = await apiClient.post<{
    message: string;
    verification_token: string;
  }>("/auth/verify-otp", {
    email,
    otp,
    purpose: "account_delete",
  });
  return data;
}

export async function deleteAccount(
  verificationToken: string,
): Promise<{ detail: string }> {
  const { data } = await apiClient.post<{ detail: string }>(
    "/auth/delete-account",
    { verification_token: verificationToken },
  );
  return data;
}
