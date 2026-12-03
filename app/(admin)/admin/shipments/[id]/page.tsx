import { notFound } from "next/navigation";
import AdminShipmentDetailPage from "@/components/admin/AdminShipmentDetailPage";

export const instant = false;

export default async function Route({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const shipmentId = Number(id);
  if (!Number.isInteger(shipmentId) || shipmentId < 1) notFound();
  return <AdminShipmentDetailPage id={shipmentId} />;
}
