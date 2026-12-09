"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  getActiveAnnouncementBanner,
  type AnnouncementBanner as AnnouncementBannerData,
} from "@/services/announcementBanners";
import {
  cloudinaryResponsiveSrcSet,
  cloudinaryThumbnail,
} from "@/lib/imageUrl";

const BANNER_IMAGE_WIDTHS = [640, 800, 960, 1080] as const;
const DESKTOP_BANNER_IMAGE_WIDTHS = [640, 960, 1280, 1600] as const;

export function AnnouncementBanner({
  initialBanner,
}: {
  initialBanner?: AnnouncementBannerData | null;
}) {
  const [banner, setBanner] = useState(initialBanner);

  useEffect(() => {
    if (initialBanner !== undefined) {
      setBanner(initialBanner);
      return;
    }

    let active = true;
    void getActiveAnnouncementBanner()
      .then((nextBanner) => {
        if (active) setBanner(nextBanner);
      })
      .catch((error: unknown) => {
        if (active) {
          console.error("Could not load the storefront announcement", error);
        }
      });

    return () => {
      active = false;
    };
  }, [initialBanner]);

  if (!banner) return null;

  const imageAlt = `${banner.headline} ${banner.headline_highlight}. ${banner.message} ${banner.cta_label}`;
  const renderArtwork = (
    imageUrl: string,
    viewport: "desktop" | "mobile" | "responsive",
    mobileImageUrl?: string,
  ) => {
    const responsiveImageSet = cloudinaryResponsiveSrcSet(
      imageUrl,
      viewport === "mobile"
        ? BANNER_IMAGE_WIDTHS
        : DESKTOP_BANNER_IMAGE_WIDTHS,
    );
    const mobileImageSet = mobileImageUrl
      ? cloudinaryResponsiveSrcSet(mobileImageUrl, BANNER_IMAGE_WIDTHS)
      : undefined;
    const image = (
      <picture className="absolute inset-0">
        {viewport === "responsive" && mobileImageUrl && (
          <source
            media="(max-width: 800px)"
            srcSet={mobileImageSet ?? mobileImageUrl}
            sizes="100vw"
          />
        )}
        {responsiveImageSet && (
          <source srcSet={responsiveImageSet} sizes="100vw" />
        )}
        <Image
          src={cloudinaryThumbnail(imageUrl, 1280) ?? imageUrl}
          alt={imageAlt}
          fill
          sizes="100vw"
          loading="eager"
          className="object-cover"
        />
      </picture>
    );
    const className = `ayokah-announcement-banner__artwork ayokah-announcement-banner__artwork--${viewport}`;

    return banner.cta_url.startsWith("/") ? (
      <Link href={banner.cta_url} className={className}>
        {image}
      </Link>
    ) : (
      <a
        href={banner.cta_url}
        className={className}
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
          rel="noopener noreferrer"
        >
          {banner.cta_label}
          <span aria-hidden="true">→</span>
        </a>
      )}
    </div>
  );
  const desktopImageUrl = banner.image_url;
  const mobileImageUrl = banner.image_mobile_url;
  const hasDesktopImage = Boolean(desktopImageUrl);
  const hasMobileImage = Boolean(mobileImageUrl);
  const primaryContent =
    desktopImageUrl && mobileImageUrl
      ? renderArtwork(desktopImageUrl, "responsive", mobileImageUrl)
      : desktopImageUrl
        ? renderArtwork(desktopImageUrl, "desktop")
        : mobileImageUrl
          ? renderTextBanner("desktop")
          : renderTextBanner();
  const mobileContent =
    desktopImageUrl && mobileImageUrl
      ? null
      : mobileImageUrl
        ? renderArtwork(mobileImageUrl, "mobile")
        : desktopImageUrl
          ? renderTextBanner("mobile")
          : null;

  return (
    <aside
      aria-label="Store announcement"
      className={`ayokah-announcement-banner ${
        hasDesktopImage || hasMobileImage
          ? "ayokah-announcement-banner--image"
          : ""
      }`}
    >
      {primaryContent}
      {mobileContent}
    </aside>
  );
}
