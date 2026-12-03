"use client";

import Link from "next/link";
import { useState } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate, formatMoney } from "@/components/admin/AdminOrdersPage";
import { Card, Row } from "@/components/admin/AdminPeopleParts";
import { StatusPill, humanise } from "@/components/admin/StatusPill";
import { Button } from "@/components/common/Button";
import { TextArea } from "@/components/common/TextArea";
import {
  actOnReturn,
  fetchPeopleItem,
  type ReturnAction,
  type ReturnDetail,
} from "@/services/adminPeople";

const ACTIONS: Record<ReturnAction, { label: string; done: string; danger?: boolean }> = {
  approve: { label: "Approve return", done: "Return approved." },
  reject: { label: "Reject", done: "Return rejected.", danger: true },
  receive: { label: "Mark item received", done: "Marked as received." },
  refund: { label: "Mark refunded", done: "Return marked as refunded." },
};

const HINTS: Record<string, string> = {
  requested: "Approve the return to let the customer send the item back, or reject it.",
  approved: "Mark the item received once it arrives back.",
  received: "Refund the customer, then mark this return refunded.",
  refunded: "This return is complete.",
  rejected: "This return was rejected.",
  cancelled: "The customer cancelled this return.",
};

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : fallback;
}

export default function AdminReturnDetailPage({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const key = ["admin-return", id];
  const [note, setNote] = useState("");
  const { data, error, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => fetchPeopleItem<ReturnDetail>(`returns/${id}`),
  });
  const act = useMutation({
    mutationFn: (action: ReturnAction) => actOnReturn(id, action, note),
    onSuccess: (detail, action) => {
      toast.success(ACTIONS[action].done);
      setNote("");
      queryClient.setQueryData(key, detail);
      void queryClient.invalidateQueries({ queryKey: ["admin-people", "returns"] });
    },
    onError: (e) => toast.error(errorText(e, "Could not update this return.")),
  });

  if (isLoading) return <p className="p-6 text-sm text-muted">Loading return…</p>;
  if (error || !data)
    return (
      <p role="alert" className="p-6 text-sm">
        This return could not be loaded.
      </p>
    );

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
      <Link
        href="/admin/returns"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Returns
      </Link>

      <header className="flex flex-wrap items-center gap-3">
        <h2 className="font-heading text-2xl font-bold">{data.reference}</h2>
        <StatusPill status={data.status} />
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card title="Returned item">
            <dl>
              <Row name="Item" value={data.item_title} />
              <Row name="Quantity" value={data.quantity} />
              <Row name="Unit price" value={formatMoney(data.unit_price, "GBP")} />
              <Row name="Refund amount" value={<b>{formatMoney(data.refund_amount, "GBP")}</b>} />
              <Row name="Reason" value={humanise(data.reason)} />
              <Row name="Customer's notes" value={data.details || "—"} />
            </dl>
          </Card>

          <Card title="Decision">
            <p className="text-sm text-muted">{HINTS[data.status]}</p>
            {data.allowed_actions.length ? (
              <div className="mt-4 space-y-3">
                <TextArea
                  aria-label="Note to the customer"
                  placeholder="Optional note added to the email the customer receives"
                  maxLength={500}
                  rows={3}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  {data.allowed_actions.map((action) => (
                    <Button
                      key={action}
                      variant={ACTIONS[action].danger ? "outline" : "primary"}
                      loading={act.isPending && act.variables === action}
                      disabled={act.isPending}
                      onClick={() => act.mutate(action)}
                    >
                      {ACTIONS[action].label}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted">
                  The customer is emailed at each step. Marking a return refunded records it
                  here and on the order; send the payment back through your payment provider.
                </p>
              </div>
            ) : null}
          </Card>
        </div>

        <aside className="space-y-6">
          <Card title="People">
            <dl>
              <Row
                name="Customer"
                value={
                  <Link
                    href={`/admin/people/customers/${data.customer_id}`}
                    className="underline-offset-2 hover:underline"
                  >
                    {data.customer_name}
                  </Link>
                }
              />
              <Row name="Email" value={data.customer_email} />
              <Row
                name="Seller"
                value={
                  data.seller_id ? (
                    <Link
                      href={`/admin/people/sellers/${data.seller_id}`}
                      className="underline-offset-2 hover:underline"
                    >
                      {data.seller_name}
                    </Link>
                  ) : (
                    "—"
                  )
                }
              />
              <Row name="Shop" value={data.shop_name ?? "—"} />
            </dl>
          </Card>
          <Card title="Order">
            <dl>
              <Row
                name="Order"
                value={
                  <Link
                    href={`/admin/orders/${data.order_id}`}
                    className="underline-offset-2 hover:underline"
                  >
                    {data.order_reference}
                  </Link>
                }
              />
              <Row name="Requested" value={formatDate(data.created_at)} />
              <Row name="Last update" value={formatDate(data.updated_at)} />
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
