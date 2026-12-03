"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { StatCard } from "@/components/admin/AdminPeopleParts";
import { Button } from "@/components/common/Button";
import {
  fetchItemOverview,
  generateItemInsights,
} from "@/services/adminPeople";

const number = (value: number) => value.toLocaleString("en-GB");

export function AdminItemsOverview({ sellerId }: { sellerId?: number }) {
  const { data } = useQuery({
    queryKey: ["admin-items-overview", sellerId],
    queryFn: () => fetchItemOverview(sellerId),
  });

  const insights = useMutation({
    mutationFn: () => generateItemInsights(sellerId),
    onError: () => toast.error("AI insights could not be generated right now."),
  });

  const result = insights.data;

  return (
    <section className="space-y-4">
      <div className="flex gap-3 overflow-x-auto pb-1 [&>*]:min-w-40 [&>*]:flex-1">
        <StatCard label="Needs attention" value={data ? number(data.needs_attention) : "—"} />
        <StatCard label="Total items" value={data ? number(data.total) : "—"} />
        <StatCard
          label="Active"
          value={
            data ? (
              <>
                {number(data.active)}
                <span className="block text-xs font-normal text-muted">
                  {number(data.draft)} draft · {number(data.inactive + data.archived)} off
                </span>
              </>
            ) : (
              "—"
            )
          }
        />
        <StatCard label="Out of stock" value={data ? number(data.out_of_stock) : "—"} />
        <StatCard label="Low stock" value={data ? number(data.low_stock) : "—"} />
        <StatCard label="Total views" value={data ? number(data.total_views) : "—"} />
        <StatCard label="Units sold" value={data ? number(data.units_sold) : "—"} />
        <StatCard label="Never ordered" value={data ? number(data.never_ordered) : "—"} />
      </div>

      <div className="rounded-2xl border border-border bg-background p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-heading text-lg font-bold">
              <Sparkles className="size-4 text-primary" aria-hidden />
              AI insights
            </h3>
            <p className="text-xs text-muted">
              A plain-language read of these numbers and the most viewed items.
            </p>
          </div>
          <Button
            variant={result ? "outline" : "primary"}
            loading={insights.isPending}
            onClick={() => insights.mutate()}
          >
            {result ? "Refresh insights" : "Generate insights"}
          </Button>
        </div>

        {result ? (
          <div className="mt-4 space-y-4 text-sm">
            <p>{result.summary}</p>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="mb-1 font-semibold">What the data shows</h4>
                <ul className="list-disc space-y-1 pl-5">
                  {result.highlights.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="mb-1 font-semibold">Suggested actions</h4>
                <ul className="list-disc space-y-1 pl-5">
                  {result.actions.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
