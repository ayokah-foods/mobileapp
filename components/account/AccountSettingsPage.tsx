"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import axios from "axios";
import {
  KeyRound,
  LoaderCircle,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { PhoneInputGroup } from "@/components/common/PhoneInputGroup";
import { TextInput } from "@/components/common/TextInput";
import { DeleteAccountSection } from "@/components/account/DeleteAccountSection";
import {
  changeAccountPassword,
  getUserAccountProfile,
  requestPasswordChangeOtp,
  updateUserAccountProfile,
  verifyPasswordChangeOtp,
  type UserAccountProfile,
} from "@/services/auth";

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item: unknown) =>
          typeof item === "object" &&
          item !== null &&
          "msg" in item &&
          typeof item.msg === "string"
            ? item.msg
            : null,
        )
        .filter((message): message is string => Boolean(message));
      if (messages.length) return messages.join(". ");
    }
  }
  if (error instanceof Error) return error.message;
  return "We could not save your profile. Please try again.";
}

type FieldErrors = Record<string, string>;

export default function AccountSettingsPage({
  accountType = "seller",
  allowAccountDeletion = false,
}: Readonly<{
  accountType?: "seller" | "customer";
  allowAccountDeletion?: boolean;
}>) {
  const [account, setAccount] = useState<UserAccountProfile | null>(null);
  const [accountForm, setAccountForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordOtp, setPasswordOtp] = useState<string[]>(Array(6).fill(""));
  const [accountErrors, setAccountErrors] = useState<FieldErrors>({});
  const [passwordErrors, setPasswordErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(true);
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [requestingPasswordOtp, setRequestingPasswordOtp] = useState(false);
  const [showPasswordOtpModal, setShowPasswordOtpModal] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordOtpError, setPasswordOtpError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    void (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const loadedAccount = await getUserAccountProfile();
        if (!active) return;

        setAccount(loadedAccount);
        setAccountForm({
          firstName: loadedAccount.first_name,
          lastName: loadedAccount.last_name ?? "",
          phone: loadedAccount.phone ?? "",
        });
      } catch (error) {
        if (active) setLoadError(getErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const updateAccountForm = (
    field: keyof typeof accountForm,
    value: string,
  ) => {
    setAccountForm((current) => ({ ...current, [field]: value }));
    setAccountErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setAccountError(null);
  };

  const handleAccountSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: FieldErrors = {};
    const firstName = accountForm.firstName.trim();
    const lastName = accountForm.lastName.trim();
    const phone = accountForm.phone.trim();
    if (!firstName || firstName.length > 100) {
      errors.firstName = "Enter a first name of up to 100 characters.";
    }
    if (lastName.length > 100) {
      errors.lastName = "Last name must be 100 characters or fewer.";
    }
    if (
      phone &&
      (phone.length > 30 ||
        !/^[+()\d.\-\s]+$/.test(phone) ||
        phone.replace(/\D/g, "").length < 5)
    ) {
      errors.phone = "Enter a valid phone number of up to 30 characters.";
    }
    setAccountErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingAccount(true);
    setAccountError(null);
    try {
      const updatedAccount = await updateUserAccountProfile({
        first_name: firstName,
        last_name: lastName || null,
        phone: phone || null,
      });
      setAccount(updatedAccount);
      setAccountForm({
        firstName: updatedAccount.first_name,
        lastName: updatedAccount.last_name ?? "",
        phone: updatedAccount.phone ?? "",
      });
      setAccountErrors({});
      toast.success("Your personal details have been saved.");
    } catch (error) {
      const message = getErrorMessage(error);
      setAccountError(message);
      toast.error(message);
    } finally {
      setSavingAccount(false);
    }
  };

  const updatePasswordForm = (
    field: keyof typeof passwordForm,
    value: string,
  ) => {
    setPasswordForm((current) => ({ ...current, [field]: value }));
    setPasswordErrors((current) => {
      const next = { ...current };
      delete next[field];
      if (field === "newPassword" || field === "confirmPassword") {
        delete next.confirmPassword;
      }
      return next;
    });
    setPasswordError(null);
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: FieldErrors = {};
    if (!passwordForm.currentPassword) {
      errors.currentPassword = "Enter your current password.";
    }
    if (
      passwordForm.newPassword.length < 8 ||
      passwordForm.newPassword.length > 128
    ) {
      errors.newPassword = "Use a password between 8 and 128 characters.";
    }
    if (passwordForm.newPassword === passwordForm.currentPassword) {
      errors.newPassword =
        "Choose a new password that is different from the current one.";
    }
    if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      errors.confirmPassword = "The passwords do not match.";
    }
    setPasswordErrors(errors);
    if (Object.keys(errors).length) return;

    setRequestingPasswordOtp(true);
    setPasswordError(null);
    try {
      await requestPasswordChangeOtp();
      setPasswordOtp(Array(6).fill(""));
      setPasswordOtpError(null);
      setShowPasswordOtpModal(true);
    } catch (error) {
      const message = getErrorMessage(error);
      setPasswordError(message);
      toast.error(message);
    } finally {
      setRequestingPasswordOtp(false);
    }
  };

  const handlePasswordOtpSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!account) {
      setPasswordOtpError("Your account email is unavailable. Reload and try again.");
      return;
    }
    const otp = passwordOtp.join("");
    if (!/^\d{6}$/.test(otp)) {
      setPasswordOtpError("Enter the 6-digit code sent to your email.");
      return;
    }

    setSavingPassword(true);
    setPasswordOtpError(null);
    let otpVerified = false;
    try {
      const { verification_token: verificationToken } =
        await verifyPasswordChangeOtp(account.email, otp);
      otpVerified = true;
      await changeAccountPassword(
        passwordForm.currentPassword,
        passwordForm.newPassword,
        verificationToken,
      );
      setShowPasswordOtpModal(false);
      setPasswordOtp(Array(6).fill(""));
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setPasswordErrors({});
      toast.success("Your password has been changed.");
    } catch (error) {
      const message = getErrorMessage(error);
      setPasswordOtpError(
        otpVerified
          ? `${message} The code has been used. Close this dialog, correct any details, and request a new code.`
          : message,
      );
      if (otpVerified) setPasswordOtp(Array(6).fill(""));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleResendPasswordOtp = async () => {
    setRequestingPasswordOtp(true);
    setPasswordOtpError(null);
    try {
      await requestPasswordChangeOtp();
      setPasswordOtp(Array(6).fill(""));
      toast.success("A new verification code has been sent.");
    } catch (error) {
      setPasswordOtpError(getErrorMessage(error));
    } finally {
      setRequestingPasswordOtp(false);
    }
  };

  const closePasswordOtpModal = () => {
    if (savingPassword || requestingPasswordOtp) return;
    setShowPasswordOtpModal(false);
    setPasswordOtpError(null);
  };

  if (loading) {
    return (
      <div
        className="flex min-h-56 items-center justify-center"
        aria-live="polite"
      >
        <LoaderCircle
          className="size-7 animate-spin text-primary"
          aria-label="Loading profile"
        />
      </div>
    );
  }

  if (loadError || !account) {
    return (
      <section className="mx-auto w-full max-w-screen-2xl space-y-4">
        <ShieldCheck className="size-8 text-tertiary" aria-hidden="true" />
        <h2 className="font-heading text-2xl font-bold text-foreground">
          We couldn&apos;t load your profile
        </h2>
        <p role="alert" className="text-sm leading-6 text-muted">
          {loadError ?? "Your profile is unavailable right now."}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setLoadAttempt((attempt) => attempt + 1)}
        >
          Try again
        </Button>
      </section>
    );
  }

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6">
      {accountError && (
        <p
          role="alert"
          className="rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm text-tertiary"
        >
          {accountError}
        </p>
      )}

      <section className="space-y-5 rounded-2xl border border-border bg-background p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserRound className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Personal details
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              Update the name and phone number associated with your {accountType}
              account. Your email address cannot be changed here.
            </p>
          </div>
        </div>

        <form onSubmit={handleAccountSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="First name"
              value={accountForm.firstName}
              onChange={(event) =>
                updateAccountForm("firstName", event.target.value)
              }
              autoComplete="given-name"
              maxLength={100}
              error={accountErrors.firstName}
              required
            />
            <TextInput
              label="Last name"
              value={accountForm.lastName}
              onChange={(event) =>
                updateAccountForm("lastName", event.target.value)
              }
              autoComplete="family-name"
              maxLength={100}
              error={accountErrors.lastName}
            />
            <PhoneInputGroup
              label="Phone number"
              value={accountForm.phone}
              onChange={(value) => updateAccountForm("phone", value)}
              preferredCountryCode={account.country_code}
              autoComplete="tel"
              error={accountErrors.phone}
              helperText="Changing this number clears its verified status. Include the country calling code where possible."
            />
            <TextInput
              label="Email address"
              type="email"
              value={account.email}
              readOnly
              aria-readonly="true"
              autoComplete="email"
              helperText={
                account.email_verified_at
                  ? "Verified email; changing email is not available here."
                  : "Changing email is not available here."
              }
            />
          </div>
          <Button
            type="submit"
            loading={savingAccount}
            className="w-full sm:w-auto"
          >
            Save personal details
          </Button>
        </form>
      </section>

      {passwordError && (
        <p
          role="alert"
          className="rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm text-tertiary"
        >
          {passwordError}
        </p>
      )}

      <section className="space-y-5 rounded-2xl border border-border bg-background p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <KeyRound className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Account security
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              Confirm your existing password and verify a code sent to your
              account email before saving a new password.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Current password"
              type="password"
              value={passwordForm.currentPassword}
              onChange={(event) =>
                updatePasswordForm("currentPassword", event.target.value)
              }
              autoComplete="current-password"
              maxLength={128}
              error={passwordErrors.currentPassword}
              required
            />
            <span className="hidden sm:block" aria-hidden="true" />
            <TextInput
              label="New password"
              type="password"
              value={passwordForm.newPassword}
              onChange={(event) =>
                updatePasswordForm("newPassword", event.target.value)
              }
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              error={passwordErrors.newPassword}
              helperText="Use between 8 and 128 characters."
              required
            />
            <TextInput
              label="Confirm new password"
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(event) =>
                updatePasswordForm("confirmPassword", event.target.value)
              }
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              error={passwordErrors.confirmPassword}
              required
            />
          </div>
          <Button
            type="submit"
            loading={requestingPasswordOtp}
            className="w-full sm:w-auto"
          >
            Continue to email verification
          </Button>
        </form>
      </section>

      {showPasswordOtpModal && account && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="password-otp-title"
            aria-describedby="password-otp-description"
            className="max-h-[min(90vh,40rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-background shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-border p-5">
              <div>
                <h2
                  id="password-otp-title"
                  className="text-lg font-semibold text-foreground"
                >
                  Confirm password change
                </h2>
                <p
                  id="password-otp-description"
                  className="mt-1 text-sm leading-6 text-muted"
                >
                  Enter the 6-digit code sent to {account.email}. The code is
                  valid for 10 minutes.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close verification dialog"
                onClick={closePasswordOtpModal}
                disabled={savingPassword || requestingPasswordOtp}
                className="rounded-lg p-2 text-muted hover:bg-surface hover:text-foreground disabled:opacity-50"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </header>

            <form onSubmit={handlePasswordOtpSubmit} className="space-y-5 p-5">
              {passwordOtpError && (
                <p
                  role="alert"
                  className="rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm text-tertiary"
                >
                  {passwordOtpError}
                </p>
              )}
              <OtpCodeInput
                value={passwordOtp}
                onChange={(value) => {
                  setPasswordOtp(value);
                  setPasswordOtpError(null);
                }}
                disabled={savingPassword || requestingPasswordOtp}
              />
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResendPasswordOtp}
                  loading={requestingPasswordOtp}
                  disabled={savingPassword}
                >
                  Resend code
                </Button>
                <Button
                  type="submit"
                  loading={savingPassword}
                  disabled={
                    requestingPasswordOtp || passwordOtp.join("").length !== 6
                  }
                >
                  Verify and change password
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {allowAccountDeletion ? (
        <DeleteAccountSection email={account.email} />
      ) : (
        accountType === "seller" && (
          <section className="space-y-4 rounded-2xl border border-tertiary/30 bg-background p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Delete your seller account
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Request deletion of your account and associated personal data.
                We may need to resolve open orders or retain records required by
                law before completing the request.
              </p>
            </div>
            <Link
              href="/delete-account"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground hover:bg-surface"
            >
              Request account deletion
            </Link>
          </section>
        )
      )}
    </div>
  );
}
