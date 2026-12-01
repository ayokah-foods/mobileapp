import type { ReactNode } from "react";
import { RequireCompleteSellerShop } from "@/components/auth/RequireCompleteSellerShop";
import { RequireRole } from "@/components/auth/RequireRole";

export default function SellerRoleLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <RequireRole role="seller">
      <RequireCompleteSellerShop>{children}</RequireCompleteSellerShop>
    </RequireRole>
  );
}
