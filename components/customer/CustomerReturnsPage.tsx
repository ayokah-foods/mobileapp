"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import axios from "axios";
import { PackageArrowBendUpLeft, X } from "lucide-react";
import toast from "react-hot-toast";
import { RelativeTime } from "@/components/common/RelativeTime";
import { formatMoney } from "@/services/customerOrders";
import {
  CUSTOMER_RETURNS_PAGE_SIZE,
  RETURN_REASONS,
  cancelCustomerReturn,
  createCustomerReturn,
  fetchCustomerReturns,
  fetchEligibleReturnItems,
  type EligibleReturnItem,
  type ReturnReason,
} from "@/services/customerReturns";

const STATUS_STYLES: Record<string, string> = {
  requested: "bg-stock-medium-surface text-stock-medium",
  approved: "bg-primary/10 text-primary",
  received: "bg-primary/10 text-primary",
  refunded: "bg-stock-high-surface text-stock-high",
  rejected: "bg-stock-low-surface text-stock-low",
  cancelled: "bg-surface text-muted",
};

function errorText(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  return "Something went wrong. Please try again.";
}

function ItemThumb({ src }: Readonly<{ src: string | null }>) {
  return (
    <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-surface">
      {src && (
        <Image
          src={src}
          alt=""
          fill
          sizes="56px"
          unoptimized
          className="object-cover"
        />
      )}
    </span>
  );
}

function ReturnDialog({
  item,
  onClose,
}: Readonly<{ item: EligibleReturnItem; onClose: () => void }>) {
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState<ReturnReason>("damaged");
  const [details, setDetails] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      createCustomerReturn({
        order_item_id: item.order_item_id,
        quantity,
        reason,
        details: details.trim() || undefined,
      }),
    onSuccess: async (created) => {
      toast.success(`Return ${created.reference} requested.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["customer-returns"] }),
        queryClient.invalidateQueries({
          queryKey: ["customer-eligible-returns"],
        }),
      ]);
      onClose();
    },
    onError: (error) => toast.error(errorText(error)),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="return-dialog-title"
        onSubmit={submit}
        className="max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-3xl bg-background p-5 sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id="return-dialog-title"
            className="font-heading text-xl font-bold"
          >
            Return an item
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-10 items-center justify-center rounded-xl text-muted hover:bg-surface"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-surface p-3">
          <ItemThumb src={item.image_url} />
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-semibold">{item.title}</p>
            <p className="text-xs text-muted">
              {item.order_reference} ·{" "}
              {formatMoney(item.unit_price, item.currency)}
            </p>
          </div>
        </div>

        <label className="block space-y-1.5 text-sm font-medium">
          Quantity (up to {item.returnable_quantity})
          <input
            type="number"
            min={1}
            max={item.returnable_quantity}
            value={quantity}
            onChange={(event) =>
              setQuantity(
                Math.min(
                  item.returnable_quantity,
                  Math.max(1, Number(event.target.value) || 1),
                ),
              )
            }
            className="min-h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:border-primary"
          />
        </label>

        <label className="block space-y-1.5 text-sm font-medium">
          Reason
          <select
            value={reason}
            onChange={(event) => setReason(event.target.value as ReturnReason)}
            className="min-h-12 w-full rounded-2xl border border-border bg-background px-4 outline-none focus:border-primary"
          >
            {RETURN_REASONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5 text-sm font-medium">
          Details (optional)
          <textarea
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            maxLength={1000}
            rows={3}
            className="w-full resize-none rounded-2xl border border-border bg-background px-4 py-3 outline-none focus:border-primary"
          />
        </label>

        <button
          type="submit"
          disabled={mutation.isPending}
          className="min-h-12 w-full rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {mutation.isPending ? "Sending…" : "Request return"}
        </button>
      </form>
    </div>
  );
}

export function CustomerReturnsPage() {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<EligibleReturnItem | null>(null);

  const eligible = useQuery({
    queryKey: ["customer-eligible-returns"],
    queryFn: ({ signal }) => fetchEligibleReturnItems(signal),
  });
  const returns = useInfiniteQuery({
    queryKey: ["customer-returns"],
    queryFn: ({ pageParam, signal }) => fetchCustomerReturns(pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (last) =>
      last.offset + last.items.length < last.total
        ? last.offset + CUSTOMER_RETURNS_PAGE_SIZE
        : undefined,
  });
  const cancel = useMutation({
    mutationFn: cancelCustomerReturn,
    onSuccess: async () => {
      toast.success("Return cancelled.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["customer-returns"] }),
        queryClient.invalidateQueries({
          queryKey: ["customer-eligible-returns"],
        }),
      ]);
    },
    onError: (error) => toast.error(errorText(error)),
  });
  const history = returns.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section aria-labelledby="returns-heading" className="space-y-6">
      <div>
        <h1
          id="returns-heading"
          className="font-heading text-2xl font-bold text-foreground"
        >
          Returns
        </h1>
        <p className="mt-1 text-sm text-muted">
          Delivered items can be returned within 14 days.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
          Ready to return
        </h2>
        {eligible.isPending ? (
          <div
            className="h-24 animate-pulse rounded-3xl bg-surface"
            role="status"
            aria-label="Loading"
          />
        ) : eligible.isError ? (
          <p
            role="alert"
            className="rounded-2xl bg-stock-low-surface p-4 text-sm text-stock-low"
          >
            We couldn’t load your eligible items.
          </p>
        ) : eligible.data.length === 0 ? (
          <p className="rounded-3xl border border-border bg-background p-5 text-sm text-muted">
            No delivered items are eligible for a return right now.
          </p>
        ) : (
          <ul className="space-y-2">
            {eligible.data.map((item) => (
              <li
                key={item.order_item_id}
                className="flex items-center gap-3 rounded-3xl border border-border bg-background p-3 sm:p-4"
              >
                <ItemThumb src={item.image_url} />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-semibold">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {item.order_reference} · return by{" "}
                    {new Intl.DateTimeFormat(undefined, {
                      dateStyle: "medium",
                    }).format(new Date(item.return_by))}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(item)}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground"
                >
                  <PackageArrowBendUpLeft size={15} aria-hidden="true" />
                  <span className="hidden sm:inline">Return</span>
                  <span className="sr-only sm:hidden">Return {item.title}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
          Your requests
        </h2>
        {returns.isPending ? (
          <div
            className="h-28 animate-pulse rounded-3xl bg-surface"
            role="status"
            aria-label="Loading"
          />
        ) : returns.isError ? (
          <div
            role="alert"
            className="rounded-2xl bg-stock-low-surface p-4 text-sm text-stock-low"
          >
            We couldn’t load your returns.{" "}
            <button
              type="button"
              onClick={() => void returns.refetch()}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        ) : history.length === 0 ? (
          <p className="rounded-3xl border border-border bg-background p-5 text-sm text-muted">
            You haven’t requested any returns.
          </p>
        ) : (
          <>
            <ul className="space-y-2">
              {history.map((request) => (
                <li
                  key={request.id}
                  className="rounded-3xl border border-border bg-background p-4"
                >
                  <div className="flex items-start gap-3">
                    <ItemThumb src={request.item.image_url} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-sm font-semibold">
                          {request.reference}
                        </p>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                            STATUS_STYLES[request.status] ??
                            "bg-surface text-muted"
                          }`}
                        >
                          {request.status}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-sm text-foreground">
                        {request.quantity} × {request.item.title}
                      </p>
                      <p className="text-xs text-muted">
                        {
                          RETURN_REASONS.find((r) => r.value === request.reason)
                            ?.label
                        }{" "}
                        · <RelativeTime value={request.created_at} />
                      </p>
                    </div>
                  </div>
                  {request.status === "requested" && (
                    <button
                      type="button"
                      disabled={cancel.isPending}
                      onClick={() => cancel.mutate(request.id)}
                      className="mt-3 min-h-10 rounded-xl border border-border px-4 text-sm font-semibold text-tertiary hover:bg-tertiary/10 disabled:opacity-60"
                    >
                      Cancel request
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {returns.hasNextPage && (
              <button
                type="button"
                disabled={returns.isFetchingNextPage}
                onClick={() => void returns.fetchNextPage()}
                className="mx-auto flex min-h-11 items-center rounded-xl border border-border px-5 text-sm font-semibold disabled:opacity-60"
              >
                {returns.isFetchingNextPage ? "Loading…" : "Load more"}
              </button>
            )}
          </>
        )}
      </div>

      {selected && (
        <ReturnDialog item={selected} onClose={() => setSelected(null)} />
      )}
    </section>
  );
}
