import { Suspense } from "react";
import { CustomerTrackOrder } from "@/components/customer/CustomerTrackOrder";

export const instant = false;

export default function TrackOrderPage() {
  return (
    <Suspense>
      <CustomerTrackOrder />
    </Suspense>
  );
}
