import type { ReactNode } from "react";
import { CustomerAccountShell } from "@/components/customer/CustomerAccountShell";

export const instant = false;

export default function CustomerAccountLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <CustomerAccountShell>{children}</CustomerAccountShell>;
}
