import { AdminFinancePage } from "@/components/admin/AdminFinancePage";

export const instant = false;

export default function Route() {
  return <AdminFinancePage kind="payout-requests" />;
}
