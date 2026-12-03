"use client";

import Link from "next/link";
import { useState } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Mail, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate, formatMoney } from "@/components/admin/AdminOrdersPage";
import { Card, Row, StatCard } from "@/components/admin/AdminPeopleParts";
import { StatusPill } from "@/components/admin/StatusPill";
import { Button } from "@/components/common/Button";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import {
  fetchPeopleItem,
  generateItemAdvice,
  messageUser,
  syncItemChannel,
  type ItemAdvice,
  type ItemChannel,
  type ItemDetail,
} from "@/services/adminPeople";

const number = (value: number) => value.toLocaleString("en-GB");

function errorText(error: unknown, fallback: string) {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === "string" ? detail : fallback;
}

const ACTIVE_CHANNEL = new Set(["submitted", "pending_sync", "pending_feed", "failed"]);

function ChannelRow({
  itemId,
  channel,
  label,
  status,
  error,
  onChanged,
}: {
  itemId: number;
  channel: ItemChannel;
  label: string;
  status: string;
  error?: string | null;
  onChanged: (detail: ItemDetail) => void;
}) {
  const isOn = ACTIVE_CHANNEL.has(status);
  const sync = useMutation({
    mutationFn: (enabled: boolean) => syncItemChannel(itemId, channel, enabled),
    onSuccess: (detail, enabled) => {
      toast.success(enabled ? `Sent to ${label}.` : `Removed from ${label}.`);
      onChanged(detail);
    },
    onError: (e) => toast.error(errorText(e, `Could not sync with ${label}.`)),
  });

  return (
    <li className="space-y-1 py-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{label}</span>
          <StatusPill status={status} />
        </div>
        <div className="flex gap-2">
          <Button
            variant={isOn ? "outline" : "primary"}
            loading={sync.isPending}
            onClick={() => sync.mutate(true)}
          >
            {isOn ? "Sync again" : "Sync now"}
          </Button>
          {isOn ? (
            <Button variant="outline" disabled={sync.isPending} onClick={() => sync.mutate(false)}>
              Remove
            </Button>
          ) : null}
        </div>
      </div>
      {error ? <p className="text-xs text-stock-low">{error}</p> : null}
    </li>
  );
}

function SellerAdvice({ item }: { item: ItemDetail }) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const advice = useMutation({
    mutationFn: () => generateItemAdvice(item.id),
    onSuccess: (result) => {
      setSubject(result.email_subject);
      setBody(result.email_body);
    },
    onError: (e) => toast.error(errorText(e, "AI advice could not be generated right now.")),
  });
  const send = useMutation({
    mutationFn: () => messageUser(item.owner_id, { channel: "email", subject, body }),
    onSuccess: () => toast.success("Email sent to the seller."),
    onError: (e) => toast.error(errorText(e, "The email could not be sent.")),
  });
  const result: ItemAdvice | undefined = advice.data;

  return (
    <section className="rounded-2xl border border-border bg-background p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-heading text-lg font-bold">
            <Sparkles className="size-4 text-primary" aria-hidden />
            AI advice for this item
          </h3>
          <p className="text-xs text-muted">
            Built from this item&apos;s views, sales, stock, channel status and what shoppers search for.
          </p>
        </div>
        <Button
          variant={result ? "outline" : "primary"}
          loading={advice.isPending}
          onClick={() => advice.mutate()}
        >
          {result ? "Refresh advice" : "Get advice"}
        </Button>
      </div>

      {result ? (
        <div className="mt-4 space-y-4 text-sm">
          <p>{result.summary}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h4 className="mb-1 font-semibold">Why it is performing this way</h4>
              <ul className="list-disc space-y-1 pl-5">
                {result.diagnosis.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-1 font-semibold">Next steps for the seller</h4>
              <ul className="list-disc space-y-1 pl-5">
                {result.seller_actions.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>

          <form
            className="space-y-3 border-t border-border pt-4"
            onSubmit={(event) => {
              event.preventDefault();
              send.mutate();
            }}
          >
            <h4 className="flex items-center gap-2 font-semibold">
              <Mail className="size-4" aria-hidden />
              Email {item.owner_name}
            </h4>
            <TextInput
              aria-label="Subject"
              maxLength={150}
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />
            <TextArea
              aria-label="Message"
              maxLength={1000}
              rows={6}
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
            <Button
              type="submit"
              loading={send.isPending}
              disabled={!subject.trim() || !body.trim()}
            >
              Send to seller
            </Button>
          </form>
        </div>
      ) : null}
    </section>
  );
}

export default function AdminItemDetailPage({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const key = ["admin-item", id];
  const { data, error, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => fetchPeopleItem<ItemDetail>(`items/${id}`),
  });

  if (isLoading) return <p className="p-6 text-sm text-muted">Loading item…</p>;
  if (error || !data)
    return (
      <p role="alert" className="p-6 text-sm">
        This item could not be loaded.
      </p>
    );

  const update = (detail: ItemDetail) => {
    queryClient.setQueryData(key, detail);
    void queryClient.invalidateQueries({ queryKey: ["admin-people", "items"] });
  };

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 sm:p-6">
      <Link
        href="/admin/items"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Items
      </Link>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-heading text-2xl font-bold">{data.title}</h2>
          <StatusPill status={data.status} />
        </div>
        <p className="text-sm text-muted">
          Sold by{" "}
          <Link
            href={`/admin/people/sellers/${data.owner_id}`}
            className="font-medium text-foreground underline-offset-2 hover:underline"
          >
            {data.owner_name}
          </Link>{" "}
          · {data.shop_name}
        </p>
        {data.attention.length ? (
          <div className="flex flex-wrap gap-1">
            {data.attention.map((reason) => (
              <StatusPill key={reason} status={reason} tone="bad" />
            ))}
          </div>
        ) : null}
      </header>

      <div className="flex gap-3 overflow-x-auto pb-1 [&>*]:min-w-40 [&>*]:flex-1">
        <StatCard label="Views" value={number(data.views)} />
        <StatCard label="Units sold" value={number(data.units_sold)} />
        <StatCard label="Orders" value={number(data.orders_count)} />
        <StatCard label="Revenue" value={formatMoney(data.revenue_gbp, "GBP")} />
        <StatCard label="In stock" value={number(data.stock_quantity)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <SellerAdvice item={data} />
        <aside className="space-y-6">
          <Card title="Details">
            <dl>
              <Row name="Category" value={data.category ?? "—"} />
              <Row
                name="Price"
                value={formatMoney(data.sales_price ?? data.regular_price, "GBP")}
              />
              <Row name="Images" value={data.image_count} />
              <Row name="Added" value={formatDate(data.created_at)} />
              <Row
                name="Item URL"
                value={
                  <a
                    href={`https://ayokah.co.uk/item/${data.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all underline-offset-2 hover:underline"
                  >
                    {`ayokah.co.uk/item/${data.slug}`}
                  </a>
                }
              />
              <Row name="Last sold" value={formatDate(data.last_sold_at)} />
            </dl>
          </Card>

          <Card title="Sales channels">
            <ul className="divide-y divide-border">
              <ChannelRow
                itemId={data.id}
                channel="meta"
                label="Meta"
                status={data.meta_status}
                error={data.meta_error}
                onChanged={update}
              />
              <ChannelRow
                itemId={data.id}
                channel="pinterest"
                label="Pinterest"
                status={data.pinterest_status}
                error={data.pinterest_error}
                onChanged={update}
              />
            </ul>
            <p className="mt-3 text-xs text-muted">
              Syncing sends the channel&apos;s whole catalogue, including this item.
            </p>
          </Card>

          <Card title="What shoppers search for">
            {data.demand.length ? (
              <ul className="space-y-1 text-sm">
                {data.demand.map((d) => (
                  <li key={d.query} className="flex justify-between gap-3">
                    <span className="min-w-0 truncate">{d.query}</span>
                    <span className="text-muted">{d.count}×</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">
                No related searches in the last 90 days.
              </p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
