"use client";

import { useState, type FormEvent } from "react";
import axios from "axios";
import { Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { TextInput } from "@/components/common/TextInput";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { useSignOut } from "@/hooks/useSignOut";
import {
  deleteAccount,
  requestAccountDeleteOtp,
  verifyAccountDeleteOtp,
} from "@/services/auth";

const EMPTY_OTP = Array<string>(6).fill("");

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  if (error instanceof Error) return error.message;
  return "We could not delete your account. Please try again.";
}

export function DeleteAccountSection({ email }: Readonly<{ email: string }>) {
  const { signOut } = useSignOut();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [otp, setOtp] = useState<string[]>(EMPTY_OTP);
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    if (busy) return;
    setOpen(false);
    setCodeSent(false);
    setConfirmText("");
    setOtp(EMPTY_OTP);
    setError(null);
  };

  const sendCode = async () => {
    setBusy(true);
    setError(null);
    try {
      await requestAccountDeleteOtp();
      setOtp(EMPTY_OTP);
      setCodeSent(true);
    } catch (sendError) {
      setError(getErrorMessage(sendError));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = otp.join("");
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }
    setBusy(true);
    setError(null);
    let verified = false;
    try {
      const { verification_token } = await verifyAccountDeleteOtp(email, code);
      verified = true;
      await deleteAccount(verification_token);
      toast.success("Your account has been deleted.");
      await signOut();
    } catch (confirmError) {
      const message = getErrorMessage(confirmError);
      setError(
        verified
          ? `${message} The code has been used. Request a new code to try again.`
          : message,
      );
      if (verified) setOtp(EMPTY_OTP);
      setBusy(false);
    }
  };

  return (
    <>
      <section className="space-y-4 rounded-2xl border border-tertiary/30 bg-background p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tertiary/10 text-tertiary">
            <Trash2 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Delete account
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              Permanently remove your personal details, saved addresses and
              sign-in. Order records are kept without your name. This cannot be
              undone.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen(true)}
          className="w-full sm:w-auto"
        >
          Delete my account
        </Button>
      </section>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            className="max-h-[min(90vh,40rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-background shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-border p-5">
              <div>
                <h2
                  id="delete-account-title"
                  className="text-lg font-semibold text-foreground"
                >
                  Delete your account?
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  {codeSent
                    ? `Enter the 6-digit code sent to ${email}. It expires in 10 minutes.`
                    : "We will email you a code to confirm it is really you."}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={close}
                disabled={busy}
                className="rounded-lg p-2 text-muted hover:bg-surface hover:text-foreground disabled:opacity-50"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </header>

            <div className="space-y-5 p-5">
              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm text-tertiary"
                >
                  {error}
                </p>
              )}
              {codeSent ? (
                <form onSubmit={confirm} className="space-y-5">
                  <OtpCodeInput
                    value={otp}
                    onChange={(value) => {
                      setOtp(value);
                      setError(null);
                    }}
                    disabled={busy}
                  />
                  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={sendCode}
                      disabled={busy}
                    >
                      Resend code
                    </Button>
                    <Button
                      type="submit"
                      loading={busy}
                      disabled={otp.join("").length !== 6}
                    >
                      Permanently delete
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <TextInput
                    label="Type DELETE to continue"
                    value={confirmText}
                    onChange={(event) => setConfirmText(event.target.value)}
                    autoComplete="off"
                  />
                  <Button
                    type="button"
                    loading={busy}
                    disabled={confirmText.trim() !== "DELETE"}
                    onClick={sendCode}
                    className="w-full sm:w-auto"
                  >
                    Send confirmation code
                  </Button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
