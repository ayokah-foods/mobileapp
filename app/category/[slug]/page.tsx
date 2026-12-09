import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowRight, ArrowUpRight, FolderTree } from "lucide-react";
import { CategoryProducts } from "@/components/category/CategoryProducts";
import {
  fetchCategories,
  fetchCategoryBySlug,
  fetchCategoryChildrenBySlug,
  findCategoryParent,
} from "@/services/categories";
import { fetchCategoryListingsBySlug } from "@/services/listings";
import {
  truncateMetadataText,
  truncatePageTitle,
} from "@/lib/seoMetadata";

const SITE_URL = "https://ayokah.co.uk";

export const instant = false;

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string | string[] }>;
};

const getCategoryBySlug = cache((slug: string) =>
  fetchCategoryBySlug(slug),
);

const getCategoryChildrenBySlug = cache((slug: string) =>
  fetchCategoryChildrenBySlug(slug),
);

function getCategoryPath(slug: string) {
  return `/category/${encodeURIComponent(slug)}`;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return {
      title: "Category not found",
      robots: { index: false, follow: true },
    };
  }

  const title = truncatePageTitle(
    category.parent_id != null
      ? `Browse ${category.name}`
      : `${category.name} categories`,
  );
  const description = truncateMetadataText(
    `Explore ${category.name} on Àyòkáh. ${
      category.description?.trim() ||
      "Shop products and services from trusted sellers across the UK."
    }`,
    155,
  );
  const canonical = getCategoryPath(category.slug);
  const image =
    category.banner_url ?? category.icon_url ?? "/twitter_bg.png";

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title,
      description,
      images: [{ url: image, alt: category.name }],
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = await getCategoryBySlug(slug);

  if (!category) notFound();

  const [children, categories] = await Promise.all([
    getCategoryChildrenBySlug(category.slug),
    (async () => {
      if (category.parent_id == null) return [];
      try {
        return await fetchCategories({
          type:
            category.type?.toLowerCase() === "service"
              ? "service"
              : "product",
          only_active: false,
        });
      } catch (error) {
        console.error(
          `Could not load the parent category image for ${category.slug}.`,
          error,
        );
        return [];
      }
    })(),
  ]);
  const parentCategory =
    category.parent_id != null
      ? findCategoryParent(categories, category.id)
      : null;
  const requestedView = Array.isArray(query.view) ? query.view[0] : query.view;
  const showProducts = requestedView === "products";
  const isProductsPage =
    showProducts || category.parent_id != null || children.length === 0;
  const requestHeaders = isProductsPage ? await headers() : null;
  const countryCode = requestHeaders
    ? requestHeaders.get("cf-ipcountry") ??
      requestHeaders.get("x-vercel-ip-country") ??
      requestHeaders.get("cloudfront-viewer-country") ??
      requestHeaders.get("x-country-code")
    : null;
  const initialListings = requestHeaders
    ? await fetchCategoryListingsBySlug(
        category.slug,
        {
          limit: 20,
          offset: 0,
          listingType: showProducts ? "product" : undefined,
        },
        undefined,
        {
          forwardedFor: requestHeaders.get("x-forwarded-for"),
          countryCode,
        },
      )
    : null;
  const categoryPath = getCategoryPath(category.slug);
  const breadcrumbItems = [
    { name: "Home", href: "/" },
    { name: "All categories", href: "/categories" },
    { name: category.name, href: categoryPath },
  ];
  const breadcrumbJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: new URL(item.href, SITE_URL).toString(),
    })),
  }).replace(/</g, "\\u003c");

  return (
    <div className="flex-1 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }}
        />

        <nav aria-label="Breadcrumb" className="mb-5">
          <ol className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
            {breadcrumbItems.map((item, index) => (
              <li key={item.href} className="flex items-center gap-2">
                {index > 0 && (
                  <ArrowRight size={13} aria-hidden="true" />
                )}
                {index === breadcrumbItems.length - 1 ? (
                  <span aria-current="page" className="text-foreground">
                    {item.name}
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {item.name}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>

        <header className="mb-8 rounded-3xl border border-border bg-linear-to-br from-surface via-background to-surface p-6 shadow-sm sm:p-8">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {category.name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
            {category.description?.trim() ||
              `Explore ${category.name} and discover products from trusted Àyòkáh sellers.`}
          </p>
        </header>

        {isProductsPage && initialListings ? (
          <CategoryProducts
            categoryName={category.name}
            categorySlug={category.slug}
            countryCode={countryCode}
            initialPage={initialListings}
            initialListingType={showProducts ? "product" : "all"}
            categoryDescription={
              category.description?.trim() ||
              parentCategory?.description?.trim() ||
              `Discover ${category.name} from trusted Àyòkáh sellers.`
            }
            parentImageUrl={
              parentCategory?.banner_url ?? parentCategory?.icon_url ?? null
            }
          />
        ) : (
          <section aria-labelledby="subcategory-heading">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="subcategory-heading"
                  className="font-heading text-2xl font-bold text-foreground"
                >
                  Explore subcategories
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Choose a category to keep browsing.
                </p>
              </div>
              <Link
                href="/categories"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary/30 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
              >
                All categories
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>

            {children.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {children.map((child) => (
                  <Link
                    key={child.id}
                    href={getCategoryPath(child.slug)}
                    className="group flex min-h-36 flex-col justify-between rounded-3xl border border-border bg-background p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <FolderTree size={21} aria-hidden="true" />
                      </span>
                      <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-muted">
                        {child.type === "service" ? "Service" : "Product"}
                      </span>
                    </div>
                    <div className="mt-6 flex items-end justify-between gap-2">
                      <h3 className="font-semibold leading-5 text-foreground transition-colors group-hover:text-primary">
                        {child.name}
                      </h3>
                      <ArrowUpRight
                        size={17}
                        className="shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-border bg-surface px-6 py-14 text-center">
                <FolderTree
                  size={28}
                  className="mx-auto text-muted"
                  aria-hidden="true"
                />
                <h3 className="mt-3 text-lg font-semibold text-foreground">
                  No subcategories yet
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Browse all categories to discover more from Àyòkáh.
                </p>
                <Link
                  href="/categories"
                  className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Browse categories
                </Link>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
