import SellerItemsManager from "@/components/seller/SellerItemsManager";

export const instant = false;

export default function SellerStockManagementPage() {
  return (
    <div className="mx-auto w-full max-w-screen-2xl">
      <SellerItemsManager mode="stock" />
    </div>
  );
}
