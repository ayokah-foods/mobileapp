"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import axios from "axios";
import { LoaderCircle, RefreshCw, ShieldAlert } from "lucide-react";
import {
  becomeSeller,
  getCurrentAuthSession,
  refreshLoginSession,
} from "@/services/auth";
import {
  AUTH_SESSION_CLEARED_EVENT,
  clearAuthSession,
  getAuthSession,
  saveAuthSession,
} from "@/services/authSession";
import { getRoleHomePath, type AuthRole } from "@/services/authRoutes";

type CheckState = "checking" | "allowed" | "error";

export function RequireRole({
  role,
  promoteCustomerToSeller = false,
  children,
}: Readonly<{
  role: AuthRole | readonly AuthRole[];
  promoteCustomerToSeller?: boolean;
  children: ReactNode;
}>) {
  const router = useRouter();
  const [checkState, setCheckState] = useState<CheckState>("checking");
  const [checkError, setCheckError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const handleSessionCleared = () => {
      router.replace("/login");
    };

    window.addEventListener(AUTH_SESSION_CLEARED_EVENT, handleSessionCleared);
    return () =>
      window.removeEventListener(
        AUTH_SESSION_CLEARED_EVENT,
        handleSessionCleared,
      );
  }, [router]);

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        let session = await getAuthSession();
        if (!active) return;

        if (Capacitor.isNativePlatform()) {
          if (!session) {
            router.replace("/login");
            return;
          }
          if (!session.user?.role) {
            if (!session.refresh_token) {
              throw new Error(
                "The saved native session is missing its refresh token.",
              );
            }
            session = await refreshLoginSession(session.refresh_token);
            await saveAuthSession(session);
          }
        } else {
          session = session?.refresh_token
            ? await refreshLoginSession(session.refresh_token)
            : await getCurrentAuthSession();
          await saveAuthSession(session);
        }

        if (!active) return;
        let accountRole = session.user?.role;
        if (!accountRole) {
          setCheckError(
            "We couldn’t verify your account role. Please retry or sign in again.",
          );
          setCheckState("error");
          return;
        }

        if (
          role === "seller" &&
          promoteCustomerToSeller &&
          accountRole === "customer"
        ) {
          session = await becomeSeller();
          await saveAuthSession(session);
          accountRole = session.user?.role;
        }

        if (!accountRole) {
          setCheckError(
            "We couldn’t verify your account role. Please retry or sign in again.",
          );
          setCheckState("error");
          return;
        }

        const allowedRoles = Array.isArray(role) ? role : [role];
        if (!allowedRoles.includes(accountRole as AuthRole)) {
          router.replace(getRoleHomePath(accountRole) ?? "/");
          return;
        }

        setCheckState("allowed");
      } catch (error: unknown) {
        if (
          axios.isAxiosError(error) &&
          [401, 403].includes(error.response?.status ?? 0)
        ) {
          await clearAuthSession();
          if (active) router.replace("/login");
          return;
        }
        if (!active) return;
        console.error("Could not verify the saved authentication session.", error);
        setCheckError(
          "We couldn’t verify your saved sign-in. Retry before signing in again.",
        );
        setCheckState("error");
      }
    })();

    return () => {
      active = false;
    };
  }, [retryCount, role, promoteCustomerToSeller, router]);

  if (checkState === "allowed") return children;

  if (checkState === "error") {
    return (
      <section
        className="mx-auto my-12 max-w-lg space-y-4 rounded-3xl border border-border bg-surface p-6 text-center sm:p-8"
        aria-labelledby="role-check-error"
      >
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-tertiary/10 text-tertiary">
          <ShieldAlert size={24} aria-hidden="true" />
        </span>
        <div>
          <h1
            id="role-check-error"
            className="font-heading text-xl font-bold text-foreground"
          >
            Sign-in check unavailable
          </h1>
          <p role="alert" className="mt-2 text-sm leading-6 text-muted">
            {checkError}
          </p>
        </div>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              setCheckState("checking");
              setCheckError(null);
              setRetryCount((count) => count + 1);
            }}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <RefreshCw size={16} aria-hidden="true" />
            Retry
          </button>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 font-semibold text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Go to sign in
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div
      className="flex min-h-[50dvh] items-center justify-center gap-3 text-sm font-medium text-muted"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <LoaderCircle size={20} className="animate-spin text-primary" aria-hidden="true" />
      Checking your sign-in…
    </div>
  );
}
