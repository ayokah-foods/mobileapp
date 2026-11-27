import type { ReactNode } from "react";
import { RequireRole } from "@/components/auth/RequireRole";

export default function CustomerRoleLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <RequireRole role="customer">{children}</RequireRole>;
}
