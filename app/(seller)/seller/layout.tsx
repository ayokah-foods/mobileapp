import type { ReactNode } from "react";
import SellerDashboardClientLayout from "@/components/seller/SellerDashboardClientLayout";

export const instant = false;

export default function SellerLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <SellerDashboardClientLayout>{children}</SellerDashboardClientLayout>;
}
