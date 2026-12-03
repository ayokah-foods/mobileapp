import { StatusPill } from "@/components/admin/StatusPill";
import type { OrderStatus, PaymentStatus } from "@/services/adminOrders";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <StatusPill status={status} />;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <StatusPill status={status} />;
}
