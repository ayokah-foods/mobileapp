"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import axios from "axios";
import { getCurrentAuthSession } from "@/services/auth";

type Audience = "checking" | "guest" | "customer" | "seller" | "other" | "error";

type SellerActionLinkProps = Readonly<{
  className: string;
  guestLabel: string;
  customerLabel: string;
  sellerLabel: string;
  children?: ReactNode;
}>;

export function SellerActionLink({
  className,
  guestLabel,
  customerLabel,
  sellerLabel,
  children,
}: SellerActionLinkProps) {
  const [audience, setAudience] = useState<Audience>("checking");

  useEffect(() => {
    let active = true;

    void getCurrentAuthSession()
      .then((session) => {
        if (!active) return;
        const role = session.user?.role;
        setAudience(
          role === "customer" || role === "seller" ? role : "other",
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          setAudience("guest");
          return;
        }
        setAudience("error");
      });

    return () => {
      active = false;
    };
  }, []);

  if (audience === "checking") {
    return (
      <span className={className} aria-live="polite" aria-busy="true">
        {guestLabel}
      </span>
    );
  }

  if (audience === "other") return null;

  if (audience === "error") {
    return (
      <Link href="/login" className={className}>
        Sign in to continue
      </Link>
    );
  }

  const href =
    audience === "seller"
      ? "/seller"
      : audience === "customer"
        ? "/onboarding/seller"
        : "/register?role=seller";
  const label =
    audience === "seller"
      ? sellerLabel
      : audience === "customer"
        ? customerLabel
        : guestLabel;

  return (
    <Link href={href} className={className}>
      {label}
      {children}
    </Link>
  );
}
