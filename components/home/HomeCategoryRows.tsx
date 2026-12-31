import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ListingCard } from "@/components/category/ListingCard";
import {
  fetchHomepageFeed,
  type HomepageListing,
  type CategoryListingsRequestContext,
} from "@/services/listings";
import { getCachedHomepageFeed as getCachedServerHomepageFeed } from "@/lib/serverPublicCache";
import type { RootCategory } from "@/services/categories";

const ROW_SIZE = 6;

interface CategoryRow {
  category: RootCategory;
  listings: HomepageListing[];
  productCount: number;
}

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state += 0x6d2b79f5;
    let result = state;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleListings<T>(
  listings: T[],
  seedValue: string,
): T[] {
  const shuffled = [...listings];
  const random = seededRandom(hashSeed(seedValue));
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}

async function loadRows(
  context: CategoryListingsRequestContext,
): Promise<CategoryRow[]> {
  try {
    const countryCode = context.countryCode?.trim().toUpperCase();
    const feed =
      countryCode && /^[A-Z]{2}$/.test(countryCode)
        ? await getCachedServerHomepageFeed(countryCode)
        : await fetchHomepageFeed(undefined, context);
    return feed.map((row) => ({
      category: row.category,
      listings: shuffleListings(
        row.items.slice(0, ROW_SIZE),
        `${row.category.id}:${row.items
          .slice(0, ROW_SIZE)
          .map((item) => item.id)
          .join(",")}`,
      ),
      productCount: row.product_count,
    }));
  } catch (error) {
    console.error("Could not load the homepage feed.", error);
    return [];
  }
}

export async function HomeCategoryRows({
  context,
}: {
  context: CategoryListingsRequestContext;
}) {
  const rows = await loadRows(context);

  if (!rows.length) {
    return (
      <p className="rounded-2xl border border-border bg-surface px-5 py-10 text-center text-sm text-muted">
        New listings will appear here soon.
      </p>
    );
  }

  return (
    <div className="space-y-10">
      {rows.map(({ category, listings }, rowIndex) => (
        <section
          key={category.id}
          aria-labelledby={`home-category-${category.id}`}
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2
              id={`home-category-${category.id}`}
              className="font-heading text-xl font-bold text-foreground sm:text-2xl"
            >
              {category.name}
            </h2>
            <Link
              href={`/category/${encodeURIComponent(category.slug)}?view=products`}
              aria-label={`See more ${category.name}`}
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-text transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              See more
              <span className="sr-only"> {category.name}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:gap-4 sm:px-6">
            {listings.map((listing, listingIndex) => (
              <li
                key={listing.id}
                className="w-40 shrink-0 snap-start sm:w-48 lg:w-56"
              >
                <ListingCard
                  listing={listing}
                  loading={
                    rowIndex === 0 && listingIndex === 0 ? "eager" : "lazy"
                  }
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
