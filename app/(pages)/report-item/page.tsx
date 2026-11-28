import { Suspense } from "react";
import type { Metadata } from "next";
import { ReportItemSection } from "@/components/report/ReportItemSection";

export const metadata: Metadata = {
  title: "Report an Item",
  description:
    "Flag counterfeit, unsafe, expired, or policy-violating listings on Àyòkáh for Trust & Safety review.",
  alternates: {
    canonical: "/report-item",
  },
};

function ReportItemSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading report form"
      className="w-full animate-pulse"
    >
      {/* Mimics Branded Header Strip */}
      <section className="ayokah-hero-surface w-full">
        <div className="ayokah-kente-strip" aria-hidden="true" />
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="h-6 w-32 rounded-full bg-primary/10" />
          <div className="mt-3 h-9 w-56 rounded-xl bg-foreground/10 sm:h-10" />
          <div className="mt-2.5 h-4 w-full max-w-2xl rounded-lg bg-foreground/10" />
          <div className="mt-1.5 h-4 w-3/4 max-w-xl rounded-lg bg-foreground/10" />
        </div>
      </section>

      {/* Mimics Form Card */}
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="space-y-6 rounded-2xl border border-border bg-background p-5 sm:p-8">
          {/* 1. Listing Information */}
          <div className="space-y-4">
            <div className="h-6 w-44 rounded-lg bg-foreground/10" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="h-11 rounded-xl bg-surface" />
              <div className="h-11 rounded-xl bg-surface" />
            </div>
            <div className="h-11 rounded-xl bg-surface" />
          </div>

          {/* 2. Reason Selection */}
          <div className="space-y-3 border-t border-border pt-6">
            <div className="h-6 w-64 rounded-lg bg-foreground/10" />
            <div className="space-y-2.5">
              <div className="h-16 rounded-xl border border-border bg-surface/60" />
              <div className="h-16 rounded-xl border border-border bg-surface/60" />
              <div className="h-16 rounded-xl border border-border bg-surface/60" />
              <div className="h-16 rounded-xl border border-border bg-surface/60" />
            </div>
          </div>

          {/* 3. Details & Upload */}
          <div className="space-y-4 border-t border-border pt-6">
            <div className="h-6 w-40 rounded-lg bg-foreground/10" />
            <div className="h-28 rounded-xl bg-surface" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="h-11 rounded-xl bg-surface" />
              <div className="h-14 rounded-xl border border-dashed border-border bg-surface/60" />
            </div>
          </div>

          {/* Submit Row */}
          <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="h-11 w-44 rounded-xl bg-surface" />
            <div className="h-12 w-36 rounded-xl bg-primary/20" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ReportItemPage() {
  return (
    <Suspense fallback={<ReportItemSkeleton />}>
      <ReportItemSection />
    </Suspense>
  );
}
