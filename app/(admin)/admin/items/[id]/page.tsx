import { notFound } from "next/navigation";
import AdminItemDetailPage from "@/components/admin/AdminItemDetailPage";

export const instant = false;

export default async function Route({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const itemId = Number(id);
  if (!Number.isInteger(itemId) || itemId < 1) notFound();
  return <AdminItemDetailPage id={itemId} />;
}
