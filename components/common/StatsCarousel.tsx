"use client";

import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useId, useRef } from "react";

export interface StatCardData {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  href?: string;
  amounts?: { label: string; value: string }[];
}

export default function StatsCarousel({
  title,
  description,
  cards,
  loading,
  showDetails = true,
}: {
  title: string;
  description: string;
  cards: StatCardData[];
  loading: boolean;
  showDetails?: boolean;
}) {
  const headingId = useId();
  const carouselRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: -1 | 1) => {
    const carousel = carouselRef.current;
    if (!carousel) return;
    carousel.scrollBy({
      left: direction * carousel.clientWidth * 0.8,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 id={headingId} className="font-heading text-xl font-bold text-foreground sm:text-2xl">{title}</h2>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <button type="button" aria-label={`Scroll ${title.toLowerCase()} left`} onClick={() => scroll(-1)} className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <ChevronLeft size={19} aria-hidden="true" />
          </button>
          <button type="button" aria-label={`Scroll ${title.toLowerCase()} right`} onClick={() => scroll(1)} className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <ChevronRight size={19} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div ref={carouselRef} role="region" aria-label={`Scrollable ${title.toLowerCase()}`} tabIndex={0} className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-4">
        {cards.map(({ label, value, detail, icon: Icon, href, amounts }) => {
          const content = (
            <>
              <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-primary/5 transition-transform duration-300 group-hover:scale-125" />
              <div className="relative flex items-start justify-between gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon size={21} strokeWidth={1.9} aria-hidden="true" />
                </span>
                {href && <ChevronRight size={18} className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />}
              </div>
              <p className="relative mt-5 text-sm font-medium text-muted">{label}</p>
              <div className="relative mt-1 min-h-9">
                {loading ? (
                  <span aria-label={`Loading ${label.toLowerCase()}`} className="mt-1 block h-8 w-24 animate-pulse rounded-lg bg-surface" />
                ) : amounts ? (
                  <div className="space-y-2">
                    {amounts.map((amount) => (
                      <div key={amount.label}>
                        <p className="wrap-break-words font-heading text-3xl font-bold tracking-tight text-foreground">{amount.value}</p>
                        <p className={showDetails ? "text-xs text-muted" : "sr-only"}>{amount.label}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="wrap-break-words font-heading text-3xl font-bold tracking-tight text-foreground">{value}</p>
                )}
              </div>
              {!loading && amounts && (
                <p className="relative mt-3 w-fit min-w-10 rounded-xl bg-primary/10 px-3 py-1 text-center font-heading text-xl font-semibold text-foreground"><span className="sr-only">Count: </span>{value}</p>
              )}
              <p className={showDetails ? "relative mt-1 text-xs leading-5 text-muted" : "sr-only"}>{detail}</p>
            </>
          );
          const className = "group relative flex min-h-44 min-w-0 flex-1 snap-start flex-col overflow-hidden rounded-2xl border border-border bg-background p-5 shadow-sm sm:p-6";
          return (
            <div key={label} className="flex w-[82%] shrink-0 snap-start sm:w-1/2 lg:w-1/3 xl:w-1/4">
              {href ? (
                <Link href={href} className={`${className} transition duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`}>
                  {content}
                </Link>
              ) : (
                <div className={className}>{content}</div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
