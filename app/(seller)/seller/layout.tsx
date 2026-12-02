import type { Metadata } from "next";
import type { ReactNode } from "react";
import SellerDashboardClientLayout from "@/components/seller/SellerDashboardClientLayout";

export const instant = false;
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function SellerLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <SellerDashboardClientLayout>{children}</SellerDashboardClientLayout>;
}
