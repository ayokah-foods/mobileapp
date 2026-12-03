import { notFound } from "next/navigation";
import AdminOrderDetailPage from "@/components/admin/AdminOrderDetailPage";

export const instant = false;

export default async function AdminOrderRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId < 1) notFound();
  return <AdminOrderDetailPage id={orderId} />;
}
