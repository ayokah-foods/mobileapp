import { notFound } from "next/navigation";
import AdminReturnDetailPage from "@/components/admin/AdminReturnDetailPage";

export const instant = false;

export default async function Route({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const returnId = Number(id);
  if (!Number.isInteger(returnId) || returnId < 1) notFound();
  return <AdminReturnDetailPage id={returnId} />;
}
