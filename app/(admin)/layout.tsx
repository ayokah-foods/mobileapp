import type { ReactNode } from "react";
import { RequireRole } from "@/components/auth/RequireRole";

export default function AdminRoleLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <RequireRole role="admin">{children}</RequireRole>;
}
