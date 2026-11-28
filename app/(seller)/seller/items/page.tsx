import SellerItemsManager from "@/components/seller/SellerItemsManager";

export const instant = false;

export default function SellerItemsPage() {
  return (
    <div className="mx-auto w-full max-w-screen-2xl">
      <SellerItemsManager mode="items" />
    </div>
  );
}
