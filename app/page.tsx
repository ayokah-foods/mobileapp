import { headers } from "next/headers";
import type { Metadata } from "next";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { HomeCategoryRows } from "@/components/home/HomeCategoryRows";
import { getCachedActiveHeroBanners } from "@/services/storefrontBanners.server";
import Script from "next/dist/client/script";

export const instant = false;
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "https://ayokah.co.uk/",
    title: "Àyòkáh — Source From the Roots of Africa",
    description:
      "Shop authentic African groceries, fashion, personal care, and more from trusted sellers.",
    images: [
      {
        url: "/twitter_bg.png",
        width: 1200,
        height: 628,
        alt: "Discover authentic African products and services on Àyòkáh",
      },
    ],
  },
};

export default async function Home() {
  const [requestHeaders, initialHeroBanners] = await Promise.all([
    headers(),
    getCachedActiveHeroBanners().catch((error: unknown) => {
      console.error("Could not load initial homepage hero banners.", error);
      return undefined;
    }),
  ]);
  const countryCode =
    requestHeaders.get("cf-ipcountry") ??
    requestHeaders.get("x-vercel-ip-country") ??
    requestHeaders.get("cloudfront-viewer-country") ??
    requestHeaders.get("x-country-code");

  return (
    <>
    <div className="flex-1 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-10">
        <h1 className="mb-4 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Shop authentic African products and services in the UK
        </h1>
        <div className="mb-8">
          <HeroCarousel initialSlides={initialHeroBanners} />
        </div>
        <HomeCategoryRows
          context={{
            forwardedFor: requestHeaders.get("x-forwarded-for"),
            countryCode,
          }}
        />
      </div>
    </div>
    <Script
				src="https://gofalcon.cloud.run/embed"
				strategy="afterInteractive"
			/>
    </>
  );
}
