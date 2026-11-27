import type { ReactNode } from "react";
import { RequireRole } from "@/components/auth/RequireRole";

export default function SellerRoleLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <RequireRole role="seller">{children}</RequireRole>;
}
