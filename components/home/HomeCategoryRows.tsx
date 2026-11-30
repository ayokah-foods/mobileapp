import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ListingCard } from "@/components/category/ListingCard";
import { fetchRootCategories, type RootCategory } from "@/services/categories";
import {
  fetchCategoryListingsBySlug,
  type CategoryListing,
  type CategoryListingsRequestContext,
} from "@/services/listings";

const ROW_SIZE = 10;

interface CategoryRow {
  category: RootCategory;
  listings: CategoryListing[];
}

async function loadRows(
  context: CategoryListingsRequestContext,
): Promise<CategoryRow[]> {
  let categories: RootCategory[];
  try {
    categories = await fetchRootCategories();
  } catch (error) {
    console.error("Could not load the home page categories.", error);
    return [];
  }

  const rows = await Promise.all(
    categories.map(async (category): Promise<CategoryRow | null> => {
      try {
        const page = await fetchCategoryListingsBySlug(
          category.slug,
          { limit: ROW_SIZE, offset: 0, listingType: category.type },
          undefined,
          context,
        );
        return page.items.length ? { category, listings: page.items } : null;
      } catch (error) {
        console.error(`Could not load listings for ${category.slug}.`, error);
        return null;
      }
    }),
  );

  // Product categories first, then services; the API order is kept within each.
  const filled = rows.filter((row): row is CategoryRow => row !== null);
  return [
    ...filled.filter((row) => row.category.type === "product"),
    ...filled.filter((row) => row.category.type === "service"),
  ];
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
      {rows.map(({ category, listings }) => (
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
              href={`/category/${encodeURIComponent(category.slug)}`}
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              See more
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:gap-4 sm:px-6">
            {listings.map((listing) => (
              <li
                key={listing.id}
                className="w-40 shrink-0 snap-start sm:w-48 lg:w-56"
              >
                <ListingCard listing={listing} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
