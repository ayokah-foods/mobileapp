import { AdminFinancePage } from "@/components/admin/AdminFinancePage";

export const instant = false;

export default async function Route({
  searchParams,
}: {
  searchParams: Promise<{ wallet_id?: string }>;
}) {
  const { wallet_id } = await searchParams;
  const id = Number(wallet_id);
  return (
    <AdminFinancePage
      kind="wallet-transactions"
      walletId={Number.isInteger(id) && id > 0 ? id : undefined}
    />
  );
}
