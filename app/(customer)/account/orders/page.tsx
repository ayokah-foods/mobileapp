import { Suspense } from "react";
import { CustomerOrdersPage } from "@/components/customer/CustomerOrdersPage";

export default function OrdersPage() {
  return (
    <Suspense>
      <CustomerOrdersPage />
    </Suspense>
  );
}
