import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { fetchCategories } from "@/services/categories";
import { fetchPublicListings } from "@/services/listings";

const SITE_URL = "https://ayokah.co.uk";
const STATIC_ROUTES = [
  "/",
  "/items",
  "/categories",
  "/about-us",
  "/contact-us",
  "/christmas-hampers",
  "/faq",
  "/how-to-order",
  "/shipping",
  "/returns",
  "/service-provider",
  "/seller-fees",
  "/become-a-seller",
  "/privacy",
  "/cookies",
  "/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const now = new Date();
  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: path === "/" ? "daily" : "weekly",
    priority: path === "/" ? 1 : 0.6,
  }));

  try {
    const [productCategories, serviceCategories] = await Promise.all([
      fetchCategories({ type: "product", only_active: true }),
      fetchCategories({ type: "service", only_active: true }),
    ]);
    const categories = [...productCategories, ...serviceCategories];
    const categoryEntries: MetadataRoute.Sitemap = Array.from(
      new Map(categories.map((category) => [category.slug, category])).values(),
    ).map((category) => ({
      url: `${SITE_URL}/category/${encodeURIComponent(category.slug)}`,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    const listingEntries: MetadataRoute.Sitemap = [];
    const shopSlugs = new Set<string>();
    let offset = 0;
    while (offset < 10_000) {
      const page = await fetchPublicListings({ limit: 100, offset });
      for (const listing of page.items) {
        listingEntries.push({
          url: `${SITE_URL}/item/${encodeURIComponent(listing.slug)}`,
          changeFrequency: listing.type === "service" ? "weekly" : "daily",
          priority: 0.8,
        });
        if (listing.shop?.slug) shopSlugs.add(listing.shop.slug);
      }
      offset += page.items.length;
      if (page.items.length === 0 || offset >= page.total) break;
    }
    const shopEntries: MetadataRoute.Sitemap = [...shopSlugs].map((slug) => ({
      url: `${SITE_URL}/shop/${encodeURIComponent(slug)}`,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    return [...staticEntries, ...categoryEntries, ...listingEntries, ...shopEntries];
  } catch (error) {
    console.error("Could not build the dynamic sitemap.", error);
    return staticEntries;
  }
}
