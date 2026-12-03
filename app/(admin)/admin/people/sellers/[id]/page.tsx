import { notFound } from "next/navigation";
import AdminSellerDetailPage from "@/components/admin/AdminSellerDetailPage";

export const instant = false;

export default async function Route({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId < 1) notFound();
  return <AdminSellerDetailPage id={userId} />;
}
