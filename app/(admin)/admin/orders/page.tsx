import AdminOrdersPage from "@/components/admin/AdminOrdersPage";

export const instant = false;

export default async function AdminOrdersRoute({
  searchParams,
}: {
  searchParams: Promise<{ seller_id?: string }>;
}) {
  const { seller_id } = await searchParams;
  const sellerId = Number(seller_id);
  return (
    <AdminOrdersPage
      sellerId={Number.isInteger(sellerId) && sellerId > 0 ? sellerId : undefined}
    />
  );
}
