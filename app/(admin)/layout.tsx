import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RequireRole } from "@/components/auth/RequireRole";
import AdminDashboardClientLayout from "@/components/admin/AdminDashboardClientLayout";

export const instant = false;
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminRoleLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <RequireRole role={["admin", "staff"]}>
      <AdminDashboardClientLayout>{children}</AdminDashboardClientLayout>
    </RequireRole>
  );
}
