"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import axios from "axios";
import {
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Package,
  Pencil,
  Star,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button, SelectDropdown, TextArea } from "@/components/common";
import {
  deleteSellerReviewReply,
  fetchSellerReviews,
  replyToSellerReview,
  type SellerReviewItem,
  type SellerReviewReport,
  type SellerReviewStatus,
} from "@/services/sellerReviews";

const PAGE_SIZE = 10;
const STATUS_OPTIONS: Array<{ value: SellerReviewStatus; label: string }> = [
  { value: "all", label: "All reviews" },
  { value: "pending", label: "Awaiting reply" },
  { value: "replied", label: "Replied" },
];

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  return error instanceof Error
    ? error.message
    : "We could not complete that request. Please try again.";
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function StarRating({
  rating,
  size = 16,
}: {
  rating: number;
  size?: number;
}) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          aria-hidden="true"
          className={
            star <= rating ? "fill-current text-primary" : "text-border"
          }
        />
      ))}
    </span>
  );
}

function ReviewCard({
  review,
  onSaved,
  onDeleted,
}: {
  review: SellerReviewItem;
  onSaved: (item: SellerReviewItem) => void;
  onDeleted: (item: SellerReviewItem) => void;
}) {
  const [editing, setEditing] = useState(!review.reply);
  const [reply, setReply] = useState(review.reply ?? "");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const saveReply = async () => {
    const nextReply = reply.trim();
    if (!nextReply) {
      setActionError("Enter a reply before sending it.");
      return;
    }
    setSaving(true);
    setActionError(null);
    try {
      const updated = await replyToSellerReview(review.id, nextReply);
      setEditing(false);
      onSaved(updated);
      toast.success(review.reply ? "Reply updated." : "Reply sent.");
    } catch (error) {
      const message = getErrorMessage(error);
      setActionError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const deleteReply = async () => {
    if (!window.confirm("Delete your reply to this review?")) return;
    setSaving(true);
    setActionError(null);
    try {
      const updated = await deleteSellerReviewReply(review.id);
      setReply("");
      setEditing(true);
      onDeleted(updated);
      toast.success("Reply deleted.");
    } catch (error) {
      const message = getErrorMessage(error);
      setActionError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="rounded-2xl border border-border bg-background p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <div className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-semibold text-primary">
          {review.customer.profile_photo ? (
            <Image
              src={review.customer.profile_photo}
              alt=""
              fill
              sizes="44px"
              className="object-cover"
            />
          ) : (
            <span>{review.customer.first_name.charAt(0).toUpperCase()}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-semibold text-foreground">
                {review.customer.name}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <StarRating rating={review.rating} />
                <span className="text-xs text-muted">
                  {formatDate(review.created_at)}
                </span>
              </div>
            </div>
            <span
              className={[
                "w-fit rounded-full px-2.5 py-1 text-xs font-medium",
                review.reply
                  ? "bg-primary/10 text-primary"
                  : "bg-tertiary/10 text-tertiary",
              ].join(" ")}
            >
              {review.reply ? "Replied" : "Awaiting reply"}
            </span>
          </div>
        </div>
      </div>

      <Link
        href={`/item/${review.listing.slug}`}
        className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-primary/40"
      >
        <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-background text-muted">
          {review.listing.image_url ? (
            <Image
              src={review.listing.image_url}
              alt=""
              fill
              sizes="48px"
              className="object-cover"
            />
          ) : (
            <Package size={19} aria-hidden="true" />
          )}
        </span>
        <span className="min-w-0">
          <span className="block text-xs text-muted">Review for</span>
          <span className="block truncate text-sm font-medium text-foreground">
            {review.listing.title}
          </span>
        </span>
        <ChevronRight
          size={18}
          className="ml-auto shrink-0 text-muted"
          aria-hidden="true"
        />
      </Link>

      {review.comment && (
        <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-foreground">
          {review.comment}
        </p>
      )}

      {review.images.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {review.images.map((image, index) => (
            <a
              key={`${image}-${index}`}
              href={image}
              target="_blank"
              rel="noreferrer"
              className="relative aspect-square overflow-hidden rounded-xl border border-border bg-surface"
              aria-label={`Open customer review photo ${index + 1}`}
            >
              <Image
                src={image}
                alt={`Customer review photo ${index + 1}`}
                fill
                sizes="(max-width: 640px) 30vw, 140px"
                className="object-cover"
              />
            </a>
          ))}
        </div>
      )}

      <div className="mt-5 border-t border-border pt-4">
        {review.reply && !editing ? (
          <div className="rounded-xl bg-primary/5 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Your reply
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  disabled={saving}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted hover:bg-primary/10 hover:text-primary disabled:opacity-50"
                >
                  <Pencil size={14} aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void deleteReply()}
                  disabled={saving}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted hover:bg-tertiary/10 hover:text-tertiary disabled:opacity-50"
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground">
              {review.reply}
            </p>
            {review.replied_at && (
              <p className="mt-2 text-xs text-muted">
                {formatDate(review.replied_at)}
              </p>
            )}
          </div>
        ) : (
          <div>
            <TextArea
              label={review.reply ? "Update your reply" : "Reply to this review"}
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              maxLength={1000}
              showCount
              rows={4}
              disabled={saving}
              error={actionError ?? undefined}
              placeholder="Thank the customer or address their feedback..."
            />
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              {review.reply && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={saving}
                  onClick={() => {
                    setReply(review.reply ?? "");
                    setEditing(false);
                    setActionError(null);
                  }}
                >
                  Cancel
                </Button>
              )}
              <Button
                type="button"
                loading={saving}
                disabled={!reply.trim()}
                onClick={() => void saveReply()}
                className="min-h-11"
              >
                {review.reply ? "Save reply" : "Send reply"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export default function SellerReviewsPage({
  initialStatus = "all",
}: {
  initialStatus?: SellerReviewStatus;
}) {
  const [report, setReport] = useState<SellerReviewReport | null>(null);
  const [status, setStatus] = useState<SellerReviewStatus>(initialStatus);
  const [rating, setRating] = useState<number | undefined>();
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetchSellerReviews(
      { status, rating, limit: PAGE_SIZE, offset },
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) setReport(result);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [loadAttempt, offset, rating, status]);

  const reload = () => {
    setLoading(true);
    setError(null);
    setLoadAttempt((attempt) => attempt + 1);
  };
  const stats = report?.stats;
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil((report?.total ?? 0) / PAGE_SIZE));

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <header>
        <p className="text-sm font-semibold text-primary">Seller feedback</p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-foreground sm:text-3xl">
          Customer reviews
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Track your shop reputation and respond directly to customer feedback.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-foreground">{error}</p>
          <Button type="button" variant="outline" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      <section aria-label="Review summary" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Average rating",
            value: stats ? stats.average_rating.toFixed(1) : "—",
            detail: "Out of 5 stars",
            icon: Star,
          },
          {
            label: "Total reviews",
            value: stats?.total_reviews ?? 0,
            detail: "Across your shop",
            icon: MessageSquareText,
          },
          {
            label: "Awaiting reply",
            value: stats?.pending_reviews ?? 0,
            detail: "Need your response",
            icon: Pencil,
          },
          {
            label: "Replied",
            value: stats?.replied_reviews ?? 0,
            detail: "Responses sent",
            icon: MessageSquareText,
          },
        ].map(({ label, value, detail, icon: Icon }) => (
          <div
            key={label}
            className="rounded-2xl border border-border bg-background p-4 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-muted">{label}</p>
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon size={18} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-heading text-3xl font-bold text-foreground">
              {loading && !report ? (
                <span className="block h-9 w-16 animate-pulse rounded-lg bg-surface" />
              ) : (
                value
              )}
            </p>
            <p className="mt-1 text-xs text-muted">{detail}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <main className="min-w-0 space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label="Review response status"
              className="flex gap-1 overflow-x-auto"
            >
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={status === option.value}
                  onClick={() => {
                    setLoading(true);
                    setError(null);
                    setStatus(option.value);
                    setOffset(0);
                  }}
                  className={[
                    "min-h-10 shrink-0 rounded-xl px-3 text-sm font-medium transition-colors",
                    status === option.value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted hover:bg-surface hover:text-foreground",
                  ].join(" ")}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <SelectDropdown
              aria-label="Filter by star rating"
              value={rating ? String(rating) : ""}
              options={[
                { value: "", label: "All ratings" },
                { value: "5", label: "5 stars" },
                { value: "4", label: "4 stars" },
                { value: "3", label: "3 stars" },
                { value: "2", label: "2 stars" },
                { value: "1", label: "1 star" },
              ]}
              onChange={(event) => {
                setLoading(true);
                setError(null);
                setRating(event.target.value ? Number(event.target.value) : undefined);
                setOffset(0);
              }}
              containerClassName="sm:w-40"
              className="min-h-10"
            />
          </div>

          <section aria-label="Reviews" aria-busy={loading} className="space-y-4">
            {loading && !report ? (
              <div className="rounded-2xl border border-border bg-background p-8 text-center text-sm text-muted">
                Loading reviews…
              </div>
            ) : report?.items.length ? (
              report.items.map((review) => (
                <ReviewCard
                  key={review.id}
                  review={review}
                  onSaved={(updated) => {
                    setReport((current) =>
                      current
                        ? {
                            ...current,
                            items: current.items.map((item) =>
                              item.id === updated.id ? updated : item,
                            ),
                          }
                        : current,
                    );
                    reload();
                  }}
                  onDeleted={(updated) => {
                    setReport((current) =>
                      current
                        ? {
                            ...current,
                            items: current.items.map((item) =>
                              item.id === updated.id ? updated : item,
                            ),
                          }
                        : current,
                    );
                    reload();
                  }}
                />
              ))
            ) : (
              <div className="rounded-2xl border border-border bg-background p-8 text-center">
                <MessageSquareText
                  size={30}
                  className="mx-auto text-muted"
                  aria-hidden="true"
                />
                <h2 className="mt-3 font-heading text-lg font-bold text-foreground">
                  No reviews found
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {status !== "all" || rating
                    ? "Try changing the review filters."
                    : "Customer reviews will appear here after they are submitted."}
                </p>
              </div>
            )}
          </section>

          {report && report.total > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-border bg-background p-3 sm:p-4">
              <p className="text-xs text-muted sm:text-sm">
                Page {currentPage} of {totalPages} · {report.total} review
                {report.total === 1 ? "" : "s"}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={offset === 0 || loading}
                  onClick={() => {
                    setLoading(true);
                    setError(null);
                    setOffset((value) => Math.max(0, value - PAGE_SIZE));
                  }}
                  className="inline-flex size-10 items-center justify-center rounded-xl border border-border text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Previous review page"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={offset + PAGE_SIZE >= report.total || loading}
                  onClick={() => {
                    setLoading(true);
                    setError(null);
                    setOffset((value) => value + PAGE_SIZE);
                  }}
                  className="inline-flex size-10 items-center justify-center rounded-xl border border-border text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next review page"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </main>

        <aside className="h-fit space-y-4 lg:sticky lg:top-6">
          <section className="rounded-2xl border border-border bg-background p-5 shadow-sm">
            <h2 className="font-heading text-lg font-bold text-foreground">
              Rating breakdown
            </h2>
            <div className="mt-4 space-y-3">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = stats?.rating_breakdown[String(star)] ?? 0;
                const percentage = stats?.total_reviews
                  ? (count / stats.total_reviews) * 100
                  : 0;
                return (
                  <div
                    key={star}
                    className="grid grid-cols-[2.5rem_minmax(0,1fr)_2rem] items-center gap-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-1 font-medium text-foreground">
                      {star}
                      <Star
                        size={13}
                        className="fill-current text-primary"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="h-2 overflow-hidden rounded-full bg-surface">
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${percentage}%` }}
                      />
                    </span>
                    <span className="text-right text-muted">{count}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-heading text-base font-bold text-foreground">
              A thoughtful reply matters
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Thank customers for their feedback. If something went wrong,
              acknowledge it and offer a clear next step.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
