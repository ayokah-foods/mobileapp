"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Search,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import { SearchInput } from "@/components/common/SearchInput";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { resolveCategoryIcon } from "@/lib/categoryIcon";
import { fetchRootCategories } from "@/services/categories";

type CategoryFilter = "all" | "product" | "service";

const LOAD_BATCH_SIZE = 12;
const CATEGORY_STALE_TIME_MS = 20 * 60 * 60 * 1000;

function isCategoryFilter(value: string): value is CategoryFilter {
  return value === "all" || value === "product" || value === "service";
}

export default function CategoriesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>("all");
  const [visibleCount, setVisibleCount] = useState(LOAD_BATCH_SIZE);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const {
    data: categories,
    error,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["root-categories"],
    queryFn: ({ signal }) => fetchRootCategories(signal, undefined, true),
    staleTime: CATEGORY_STALE_TIME_MS,
  });

  const categoryList = useMemo(() => categories ?? [], [categories]);
  const filteredCategories = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return categoryList.filter((category) => {
      const matchesType =
        activeFilter === "all" || category.type === activeFilter;
      const searchableText =
        `${category.name} ${category.description ?? ""}`.toLowerCase();

      return matchesType && searchableText.includes(normalizedSearch);
    });
  }, [activeFilter, categoryList, searchTerm]);

  const visibleCategories = useMemo(
    () => filteredCategories.slice(0, visibleCount),
    [filteredCategories, visibleCount],
  );
  const firstBannerCategoryId = visibleCategories.find(
    (category) => category.banner_url,
  )?.id;
  const hasMore = visibleCategories.length < filteredCategories.length;

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasMore || isPending || error) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((count) =>
            Math.min(count + LOAD_BATCH_SIZE, filteredCategories.length),
          );
        }
      },
      { rootMargin: "0px 0px 240px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [error, filteredCategories.length, hasMore, isPending, visibleCount]);

  const countForFilter = (filter: CategoryFilter) =>
    filter === "all"
      ? categoryList.length
      : categoryList.filter((category) => category.type === filter).length;

  const categoryFilterOptions = [
    { value: "all", label: `All categories (${categoryList.length})` },
    {
      value: "product",
      label: `Products (${countForFilter("product")})`,
    },
    {
      value: "service",
      label: `Services (${countForFilter("service")})`,
    },
  ];

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setVisibleCount(LOAD_BATCH_SIZE);
  };

  const handleFilterChange = (value: string) => {
    if (!isCategoryFilter(value)) return;
    setActiveFilter(value);
    setVisibleCount(LOAD_BATCH_SIZE);
  };

  return (
    <div className="flex-1 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <nav aria-label="Breadcrumb" className="mb-5">
          <ol className="flex items-center gap-2 text-xs font-medium text-muted">
            <li>
              <Link
                href="/"
                className="transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
              >
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ArrowRight size={13} />
            </li>
            <li aria-current="page" className="text-foreground">
              Categories
            </li>
          </ol>
        </nav>

        <section className="mb-8 flex flex-col justify-between gap-6 rounded-3xl border border-border bg-linear-to-br from-surface via-background to-surface p-6 shadow-sm sm:flex-row sm:items-end sm:p-8">
          <div className="max-w-2xl">
            <span hidden className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
              Explore all categories
            </span>
            <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
               Explore all categories
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted sm:text-base">
              Find everyday essentials, authentic African favourites, and
              services from trusted sellers.
            </p>
          </div>

        </section>

        <section aria-label="Browse categories">
          <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-end">
            <SearchInput
              value={searchTerm}
              onChange={handleSearchChange}
              placeholder="Search categories"
              aria-label="Search categories"
              containerClassName="w-full"
            />
            <SelectDropdown
              label="Category type"
              options={categoryFilterOptions}
              value={activeFilter}
              onChange={(event) => handleFilterChange(event.target.value)}
              containerClassName="w-full"
            />
          </div>

          {!isPending && !error && (
            <div className="sr-only" aria-live="polite">
              {filteredCategories.length} categories found
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-tertiary/30 bg-tertiary/5 p-6 text-center"
            >
              <h2 className="font-semibold text-foreground">
                Categories couldn&apos;t load
              </h2>
              <p className="mt-1 text-sm text-muted">
                Check your connection and try again.
              </p>
              <Button
                type="button"
                onClick={() => void refetch()}
                className="mt-4"
              >
                Try again
              </Button>
            </div>
          )}

          {isPending && (
            <div
              aria-label="Loading categories"
              className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            >
              {Array.from({ length: 10 }, (_, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-3xl border border-border bg-background"
                >
                  <div className="aspect-4/3 animate-pulse bg-surface" />
                  <div className="space-y-2 p-4">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-surface" />
                    <div className="h-3 w-full animate-pulse rounded bg-surface" />
                    <div className="h-3 w-2/3 animate-pulse rounded bg-surface" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isPending && !error && filteredCategories.length > 0 && (
            <>
              <p className="mb-3 text-xs font-medium text-muted">
                Showing {visibleCategories.length} of {filteredCategories.length}{" "}
                categories
              </p>
              <div
                className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
              >
                {visibleCategories.map((category) => (
                  <Link
                    key={category.id}
                    href={`/category/${category.slug}`}
                    className="group overflow-hidden rounded-3xl border border-border bg-background shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <div className="relative aspect-4/3 overflow-hidden bg-surface">
                      {category.banner_url ? (
                        <Image
                          src={category.banner_url}
                          alt=""
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                          loading={
                            category.id === firstBannerCategoryId
                              ? "eager"
                              : "lazy"
                          }
                          unoptimized
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-surface via-background to-surface">
                          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            {resolveCategoryIcon(category, 34)}
                          </span>
                        </div>
                      )}
                      <span className="absolute left-3 top-3 rounded-full border border-border bg-background/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-foreground">
                        {category.type === "service" ? "Service" : "Product"}
                      </span>
                    </div>
                    <div className="p-3.5 sm:p-4">
                      <h2 className="line-clamp-1 text-sm font-bold text-foreground transition-colors group-hover:text-primary sm:text-base">
                        {category.name}
                      </h2>
                      <p className="mt-1.5 line-clamp-2 min-h-10 text-xs leading-5 text-muted">
                        {category.description?.trim() ||
                          "Explore trusted Àyòkáh sellers in this category."}
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                        Explore
                        <ArrowUpRight
                          size={14}
                          className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
              {hasMore ? (
                <div
                  ref={loadMoreRef}
                  data-category-load-sentinel
                  role="status"
                  aria-live="polite"
                  className="mt-8 flex items-center justify-center gap-2 border-t border-border pt-6 text-sm font-medium text-muted"
                >
                  <ArrowDown size={16} aria-hidden="true" />
                  Keep scrolling to discover more categories
                </div>
              ) : (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-8 flex flex-col items-center gap-3 border-t border-border pt-8 text-center"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Sparkles size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-semibold text-foreground">
                      You&apos;re all caught up
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {searchTerm.trim()
                        ? `You've reached the end of the results for "${searchTerm.trim()}".`
                        : activeFilter === "all"
                          ? "You've reached the end of all categories."
                          : `You've seen all ${activeFilter} categories.`}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}

          {!isPending && !error && filteredCategories.length === 0 && (
            <div className="rounded-3xl border border-border bg-surface px-6 py-14 text-center">
              <Search size={28} className="mx-auto text-muted" />
              <h2 className="mt-3 text-lg font-semibold text-foreground">
                No categories found
              </h2>
              <p className="mt-1 text-sm text-muted">
                Try another search or clear the selected filter.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchTerm("");
                  setActiveFilter("all");
                  setVisibleCount(LOAD_BATCH_SIZE);
                }}
                className="mt-4"
              >
                Clear filters
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
