import { AdminDeliveryZonesPage } from "@/components/admin/AdminPeopleLists";

export const instant = false;

export default async function Route({
  searchParams,
}: {
  searchParams: Promise<{ seller_id?: string }>;
}) {
  const { seller_id } = await searchParams;
  const sellerId = Number(seller_id);
  return (
    <AdminDeliveryZonesPage
      sellerId={Number.isInteger(sellerId) && sellerId > 0 ? sellerId : undefined}
    />
  );
}
