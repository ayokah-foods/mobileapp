import SellerOrdersPage from "@/components/seller/SellerOrdersPage";

export const instant = false;

export default function OrdersPage() {
  return (
    <div className="mx-auto w-full max-w-screen-2xl">
      <SellerOrdersPage />
    </div>
  );
}
