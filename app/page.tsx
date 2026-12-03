import { headers } from "next/headers";
import type { Metadata } from "next";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { HomeCategoryRows } from "@/components/home/HomeCategoryRows";

export const instant = false;
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "https://ayokah.co.uk/" },
};

export default async function Home() {
  const requestHeaders = await headers();
  const countryCode =
    requestHeaders.get("cf-ipcountry") ??
    requestHeaders.get("x-vercel-ip-country") ??
    requestHeaders.get("cloudfront-viewer-country") ??
    requestHeaders.get("x-country-code");

  return (
    <div className="flex-1 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-10">
        <div className="mb-8">
          <HeroCarousel />
        </div>
        <HomeCategoryRows
          context={{
            forwardedFor: requestHeaders.get("x-forwarded-for"),
            countryCode,
          }}
        />
      </div>
    </div>
  );
}
