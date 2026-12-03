import { redirect } from "next/navigation";

export const instant = false;

export default function Route() {
  redirect("/admin/finance/payout-requests");
}
