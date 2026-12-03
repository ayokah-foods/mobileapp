import { notFound } from "next/navigation";
import { AdminPayoutRequestDetailPage } from "@/components/admin/AdminFinancePage";

export const instant = false;

export default async function Route({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const payoutId = Number(id);
  if (!Number.isInteger(payoutId) || payoutId < 1) notFound();
  return <AdminPayoutRequestDetailPage id={payoutId} />;
}
