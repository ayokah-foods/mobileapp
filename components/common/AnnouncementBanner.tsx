"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { getActiveAnnouncementBanner } from "@/services/announcementBanners";

export function AnnouncementBanner() {
  const { data: banner, error } = useQuery({
    queryKey: ["active-announcement-banner"],
    queryFn: getActiveAnnouncementBanner,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (error) console.error("Could not load the storefront announcement", error);
  }, [error]);

  if (!banner) return null;

  const imageAlt = `${banner.headline} ${banner.headline_highlight}. ${banner.message} ${banner.cta_label}`;
  const renderArtwork = (
    imageUrl: string,
    viewport: "desktop" | "mobile",
  ) => {
    const image = (
      <Image
        src={imageUrl}
        alt={imageAlt}
        fill
        sizes="100vw"
        className="object-cover"
      />
    );
    const className =
      viewport === "desktop"
        ? "ayokah-announcement-banner__artwork ayokah-announcement-banner__artwork--desktop"
        : "ayokah-announcement-banner__artwork ayokah-announcement-banner__artwork--mobile";

    return banner.cta_url.startsWith("/") ? (
      <Link href={banner.cta_url} className={className}>
        {image}
      </Link>
    ) : (
      <a
        href={banner.cta_url}
        className={className}
        target="_blank"
        rel="noopener noreferrer"
      >
        {image}
      </a>
    );
  };
  const renderTextBanner = (viewport?: "desktop" | "mobile") => (
    <div
      className={`ayokah-announcement-banner__content${
        viewport ? ` ayokah-announcement-banner__content--${viewport}` : ""
      }`}
    >
      <h2 className="ayokah-announcement-banner__headline">
        {banner.headline}{" "}
        <span className="ayokah-announcement-banner__highlight">
          {banner.headline_highlight}
        </span>
      </h2>
      <p className="ayokah-announcement-banner__message">{banner.message}</p>
      {banner.cta_url.startsWith("/") ? (
        <Link href={banner.cta_url} className="ayokah-announcement-banner__cta">
          {banner.cta_label}
          <span aria-hidden="true">→</span>
        </Link>
      ) : (
        <a
          href={banner.cta_url}
          className="ayokah-announcement-banner__cta"
          target="_blank"
          rel="noopener noreferrer"
        >
          {banner.cta_label}
          <span aria-hidden="true">→</span>
        </a>
      )}
    </div>
  );

  return (
    <aside
      aria-label="Store announcement"
      className={`ayokah-announcement-banner ${
        banner.image_url || banner.image_mobile_url
          ? "ayokah-announcement-banner--image"
          : ""
      }`}
    >
      {banner.image_url
        ? renderArtwork(banner.image_url, "desktop")
        : banner.image_mobile_url
          ? renderTextBanner("desktop")
          : renderTextBanner()}
      {banner.image_mobile_url
        ? renderArtwork(banner.image_mobile_url, "mobile")
        : banner.image_url
          ? renderTextBanner("mobile")
          : null}
    </aside>
  );
}
