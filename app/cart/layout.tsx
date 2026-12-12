import type { Metadata } from "next";
import type { ReactNode } from "react";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ shared?: string | string[] }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const sharedParam = Array.isArray(params?.shared)
    ? params.shared[0]
    : params?.shared;

  let imageUrl = "https://ayokah.co.uk/android-chrome-512x512.png";
  let itemCount = 0;

  if (sharedParam) {
    try {
      const normalized = sharedParam.replace(/-/g, "+").replace(/_/g, "/");
      const padded =
        normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
      const decoded = JSON.parse(
        Buffer.from(padded, "base64").toString("utf8"),
      ) as {
        items?: Array<{ s?: unknown; q?: unknown }>;
      };
      const items = Array.isArray(decoded.items) ? decoded.items : [];
      itemCount = items.length;
      const firstSlug =
        items.find(
          (item) => typeof item.s === "string" && typeof item.q === "number",
        )?.s;
      if (typeof firstSlug === "string") {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL ||
          "https://appi.ayokah.co.uk/v2";
        const response = await fetch(
          `${apiUrl.replace(/\/+$/, "")}/listings/details/${encodeURIComponent(firstSlug)}`,
          { next: { revalidate: 3600 } },
        );
        if (response.ok) {
          const listing = (await response.json()) as {
            images?: Array<{ url?: string }>;
          };
          if (listing.images?.[0]?.url) imageUrl = listing.images[0].url;
        }
      }
    } catch {
      // Keep the branded cart preview if the shared payload is invalid.
    }
  }

  const title =
    itemCount > 0
      ? `My Ayokah Cart · ${itemCount} item${itemCount === 1 ? "" : "s"}`
      : "Your Cart";
  const description =
    itemCount > 0
      ? "View this Àyòkáh cart and complete checkout."
      : "Review items in your Àyòkáh cart before checkout.";

  return {
    title,
    description,
    alternates: { canonical: "/cart" },
    robots: { index: false, follow: false },
    openGraph: {
      type: "website",
      url: sharedParam
        ? `https://ayokah.co.uk/cart?shared=${encodeURIComponent(sharedParam)}`
        : "https://ayokah.co.uk/cart",
      siteName: "Àyòkáh",
      title,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default function CartLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}
