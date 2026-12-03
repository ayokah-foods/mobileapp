"use client";

import Link from "next/link";
import { useState } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate, formatMoney } from "@/components/admin/AdminOrdersPage";
import { Card, Row } from "@/components/admin/AdminPeopleParts";
import { StatusPill } from "@/components/admin/StatusPill";
import { Button } from "@/components/common/Button";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import {
  fetchPeopleItem,
  updateShipmentTracking,
  type ShipmentDetail,
} from "@/services/adminPeople";
import { refundAdminShipment, resolveAdminShipment } from "@/services/sellerShipping";

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : fallback;
}

const address = (value: Record<string, unknown>) =>
  Object.values(value)
    .filter((part) => typeof part === "string" && part.trim())
    .join(", ") || "—";

function TrackingForm({
  shipment,
  onSaved,
}: {
  shipment: ShipmentDetail;
  onSaved: (detail: ShipmentDetail) => void;
}) {
  const [number, setNumber] = useState(shipment.tracking_number ?? "");
  const [trackingUrl, setTrackingUrl] = useState(shipment.tracking_url ?? "");
  const [labelUrl, setLabelUrl] = useState(shipment.label_url ?? "");
  const save = useMutation({
    mutationFn: () =>
      updateShipmentTracking(shipment.id, {
        tracking_number: number,
        tracking_url: trackingUrl,
        label_url: labelUrl,
      }),
    onSuccess: (detail) => {
      toast.success("Tracking saved.");
      onSaved(detail);
    },
    onError: (e) => toast.error(errorText(e, "Could not save tracking.")),
  });

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <TextInput
        aria-label="Tracking number"
        placeholder="Tracking number"
        value={number}
        onChange={(event) => setNumber(event.target.value)}
      />
      <TextInput
        aria-label="Tracking link"
        placeholder="Tracking link (https://…)"
        value={trackingUrl}
        onChange={(event) => setTrackingUrl(event.target.value)}
      />
      <TextInput
        aria-label="Label link"
        placeholder="Label link (https://…)"
        value={labelUrl}
        onChange={(event) => setLabelUrl(event.target.value)}
      />
      <Button type="submit" loading={save.isPending}>
        Save tracking
      </Button>
    </form>
  );
}

function Resolution({
  shipment,
  onDone,
}: {
  shipment: ShipmentDetail;
  onDone: () => void;
}) {
  const [note, setNote] = useState("");
  const [number, setNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [labelUrl, setLabelUrl] = useState("");
  const refund = useMutation({
    mutationFn: () => refundAdminShipment(shipment.id, note.trim()),
    onSuccess: () => {
      toast.success("Seller's shipping wallet credited.");
      onDone();
    },
    onError: (e) => toast.error(errorText(e, "Could not refund this shipment.")),
  });
  const resolve = useMutation({
    mutationFn: (action: "mark_booked" | "release_funds") =>
      resolveAdminShipment(shipment.id, {
        action,
        note: note.trim(),
        tracking_number: number.trim() || undefined,
        tracking_url: trackingUrl.trim() || undefined,
        label_url: labelUrl.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Booking resolved.");
      onDone();
    },
    onError: (e) => toast.error(errorText(e, "Could not resolve this booking.")),
  });
  const noteOk = note.trim().length >= 5;

  if (shipment.status === "booked") {
    return (
      <Card title="Refund to seller wallet">
        <div className="space-y-3">
          <TextArea
            aria-label="Reason for the refund"
            placeholder="Reason (at least 5 characters)"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <Button
            variant="outline"
            loading={refund.isPending}
            disabled={!noteOk}
            onClick={() => refund.mutate()}
          >
            Credit {formatMoney(shipment.total_gbp, "GBP")} to wallet
          </Button>
        </div>
      </Card>
    );
  }

  if (shipment.status === "booking") {
    return (
      <Card title="Resolve stuck booking">
        <div className="space-y-3">
          <p className="text-sm text-muted">
            Available five minutes after the booking started. Mark it booked if the carrier
            accepted it, or release the funds back to the seller.
          </p>
          <TextArea
            aria-label="Resolution note"
            placeholder="Note (at least 5 characters)"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <TextInput
            aria-label="Tracking number"
            placeholder="Tracking number (if booked)"
            value={number}
            onChange={(event) => setNumber(event.target.value)}
          />
          <TextInput
            aria-label="Tracking link"
            placeholder="Tracking link (https://…)"
            value={trackingUrl}
            onChange={(event) => setTrackingUrl(event.target.value)}
          />
          <TextInput
            aria-label="Label link"
            placeholder="Label link (https://…)"
            value={labelUrl}
            onChange={(event) => setLabelUrl(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              loading={resolve.isPending && resolve.variables === "mark_booked"}
              disabled={!noteOk || resolve.isPending}
              onClick={() => resolve.mutate("mark_booked")}
            >
              Mark as booked
            </Button>
            <Button
              variant="outline"
              loading={resolve.isPending && resolve.variables === "release_funds"}
              disabled={!noteOk || resolve.isPending}
              onClick={() => resolve.mutate("release_funds")}
            >
              Release funds
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return null;
}

export default function AdminShipmentDetailPage({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const key = ["admin-shipment", id];
  const { data, error, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => fetchPeopleItem<ShipmentDetail>(`shipments/${id}`),
  });

  if (isLoading) return <p className="p-6 text-sm text-muted">Loading shipment…</p>;
  if (error || !data)
    return (
      <p role="alert" className="p-6 text-sm">
        This shipment could not be loaded.
      </p>
    );

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: key });
    void queryClient.invalidateQueries({ queryKey: ["admin-people", "shipments"] });
  };
  const saved = (detail: ShipmentDetail) => {
    queryClient.setQueryData(key, detail);
    refresh();
  };

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
      <Link
        href="/admin/shipments"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Shipments
      </Link>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-heading text-2xl font-bold">{data.reference}</h2>
          <StatusPill status={data.status} />
        </div>
        <p className="text-sm text-muted">
          Booked by{" "}
          <Link
            href={`/admin/people/sellers/${data.owner_id}`}
            className="font-medium text-foreground underline-offset-2 hover:underline"
          >
            {data.owner_name}
          </Link>
          {data.shop_name ? ` · ${data.shop_name}` : ""}
        </p>
        {data.failure_reason ? (
          <p role="alert" className="text-sm text-stock-low">
            {data.failure_reason}
          </p>
        ) : null}
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <Card title="Shipment">
            <dl>
              <Row name="Carrier" value={<span className="capitalize">{data.provider}</span>} />
              <Row name="Carrier reference" value={data.external_reference ?? "—"} />
              <Row name="Expected delivery" value={data.expected_delivery ?? "—"} />
              <Row name="Carrier cost" value={formatMoney(data.carrier_cost_gbp, "GBP")} />
              <Row name="Service fee" value={formatMoney(data.service_fee_gbp, "GBP")} />
              <Row name="Total charged" value={<b>{formatMoney(data.total_gbp, "GBP")}</b>} />
              <Row name="Created" value={formatDate(data.created_at)} />
              <Row name="Admin note" value={data.admin_note ?? "—"} />
            </dl>
          </Card>
          <Card title="Route">
            <dl>
              <Row name="From" value={address(data.origin)} />
              <Row name="To" value={address(data.destination)} />
              <Row name="Parcel" value={address(data.parcel)} />
            </dl>
          </Card>
          <Resolution shipment={data} onDone={refresh} />
        </div>

        <aside className="space-y-6">
          <Card title="Label & tracking">
            <div className="mb-4 flex flex-wrap gap-3 text-sm">
              {data.label_url ? (
                <a
                  href={data.label_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
                >
                  Open label <ExternalLink className="size-3.5" aria-hidden />
                </a>
              ) : (
                <span className="text-muted">No label yet</span>
              )}
              {data.tracking_url ? (
                <a
                  href={data.tracking_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
                >
                  Track parcel <ExternalLink className="size-3.5" aria-hidden />
                </a>
              ) : null}
            </div>
            {data.status === "booked" ? (
              <TrackingForm key={data.tracking_number ?? ""} shipment={data} onSaved={saved} />
            ) : (
              <p className="text-sm text-muted">
                Tracking can be edited once the shipment is booked.
              </p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
