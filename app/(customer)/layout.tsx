import type { ReactNode } from "react";
import type { Metadata } from "next";
import { RequireRole } from "@/components/auth/RequireRole";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function CustomerRoleLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <RequireRole role="customer">{children}</RequireRole>;
}
