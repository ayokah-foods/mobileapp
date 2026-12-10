"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  getActiveHeroBanners,
  type HeroBanner,
} from "@/services/heroBanners";
import {
  cloudinaryResponsiveSrcSet,
  cloudinaryThumbnail,
} from "@/lib/imageUrl";

const BANNER_STALE_TIME_MS = 30 * 24 * 60 * 60 * 1000;
const ROTATION_INTERVAL_MS = 5000;
const SWIPE_THRESHOLD_PX = 50;
const HERO_IMAGE_WIDTHS = [320, 480, 640, 720, 800, 960, 1280, 1440] as const;
const HERO_IMAGE_SIZES =
  "(min-width: 1280px) 1232px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";

export function HeroCarousel({
  initialSlides,
}: {
  initialSlides?: HeroBanner[];
}) {
  const { data: slides = [] } = useQuery({
    queryKey: ["hero-banners-active"],
    queryFn: ({ signal }) => getActiveHeroBanners(signal),
    staleTime: BANNER_STALE_TIME_MS,
    initialData: initialSlides,
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const drag = useRef<{ x: number; id: number; moved: boolean } | null>(null);
  const viewport = useRef<HTMLDivElement>(null);

  const count = slides.length;
  const current = count ? activeIndex % count : 0;
  const firstSlide = slides[0];
  const firstMobileImageUrl = firstSlide
    ? firstSlide.image_mobile_url ?? firstSlide.image_url
    : undefined;
  const firstMobileSrcSet = cloudinaryResponsiveSrcSet(
    firstMobileImageUrl,
    HERO_IMAGE_WIDTHS,
  );
  const firstDesktopSrcSet = cloudinaryResponsiveSrcSet(
    firstSlide?.image_url,
    HERO_IMAGE_WIDTHS,
  );
  const go = useCallback(
    (index: number) => {
      if (count) setActiveIndex((index + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(
      () => setActiveIndex((index) => (index + 1) % count),
      ROTATION_INTERVAL_MS,
    );
    return () => window.clearInterval(timer);
  }, [count, paused, current]);

  if (count === 0) return null;

  const onPointerDown = (event: React.PointerEvent) => {
    if (count < 2 || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }
    drag.current = { x: event.clientX, id: event.pointerId, moved: false };
    setPaused(true);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    const delta = event.clientX - state.x;
    if (!state.moved && Math.abs(delta) > 6) {
      state.moved = true;
      viewport.current?.setPointerCapture(event.pointerId);
    }
    if (state.moved) setDragOffset(delta);
  };

  const endDrag = (event: React.PointerEvent) => {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    const delta = event.clientX - state.x;
    if (state.moved) {
      if (delta <= -SWIPE_THRESHOLD_PX) go(current + 1);
      else if (delta >= SWIPE_THRESHOLD_PX) go(current - 1);
      // Let the click handler see the drag before it is cleared.
      window.setTimeout(() => {
        drag.current = null;
      }, 0);
    } else {
      drag.current = null;
    }
    setDragOffset(0);
    setPaused(false);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowLeft") go(current - 1);
    if (event.key === "ArrowRight") go(current + 1);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured offers"
      className="group relative select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => !drag.current && setPaused(false)}
      onKeyDown={onKeyDown}
    >
      {firstSlide && firstMobileImageUrl && (
        <>
          <link
            rel="preload"
            as="image"
            href={
              cloudinaryThumbnail(firstMobileImageUrl, 1280) ??
              firstMobileImageUrl
            }
            imageSrcSet={firstMobileSrcSet}
            imageSizes={HERO_IMAGE_SIZES}
            media="(max-width: 639px)"
            fetchPriority="high"
          />
          <link
            rel="preload"
            as="image"
            href={
              cloudinaryThumbnail(firstSlide.image_url, 1280) ??
              firstSlide.image_url
            }
            imageSrcSet={firstDesktopSrcSet}
            imageSizes={HERO_IMAGE_SIZES}
            media="(min-width: 640px)"
            fetchPriority="high"
          />
        </>
      )}
      <div
        ref={viewport}
        className="overflow-hidden rounded-2xl bg-surface touch-pan-y"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          className={`flex ${
            dragOffset ? "" : "transition-transform duration-500 ease-out"
          }`}
          style={{
            transform: `translateX(calc(${-current * 100}% + ${dragOffset}px))`,
          }}
        >
          {slides.map((slide, index) => {
            const mobileImageUrl = slide.image_mobile_url ?? slide.image_url;
            const desktopSrcSet = cloudinaryResponsiveSrcSet(
              slide.image_url,
              HERO_IMAGE_WIDTHS,
            );
            const mobileSrcSet = cloudinaryResponsiveSrcSet(
              mobileImageUrl,
              HERO_IMAGE_WIDTHS,
            );
            const content = (
              <>
                <div className="relative aspect-[16/9] w-full sm:aspect-[3/1]">
                  <picture className="absolute inset-0">
                    <source
                      media="(max-width: 639px)"
                      srcSet={mobileSrcSet ?? mobileImageUrl}
                      sizes={HERO_IMAGE_SIZES}
                    />
                    {desktopSrcSet && (
                      <source
                        media="(min-width: 640px)"
                        srcSet={desktopSrcSet}
                        sizes={HERO_IMAGE_SIZES}
                      />
                    )}
                    <Image
                      src={
                        cloudinaryThumbnail(slide.image_url, 1280) ??
                        slide.image_url
                      }
                      alt={slide.image_alt}
                      fill
                      sizes={HERO_IMAGE_SIZES}
                      loading={index === 0 ? "eager" : "lazy"}
                      fetchPriority={index === 0 ? "high" : "auto"}
                      unoptimized
                      draggable={false}
                      className="object-cover"
                    />
                  </picture>
                  {(slide.subtitle || slide.cta_label) && (
                    <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/60 to-transparent p-4 pt-10 sm:p-8">
                      <h2 className="font-heading text-lg font-bold text-white sm:text-3xl">
                        {slide.title}
                      </h2>
                      {slide.subtitle && (
                        <p className="mt-1 line-clamp-2 max-w-xl text-sm text-white/90 sm:text-base">
                          {slide.subtitle}
                        </p>
                      )}
                      {slide.cta_label && (
                        <span className="mt-3 inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
                          {slide.cta_label}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </>
            );
            return (
              <div
                key={slide.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${count}`}
                aria-hidden={index !== current}
                className="w-full shrink-0"
              >
                {slide.link_url ? (
                  <Link
                    href={slide.link_url}
                    tabIndex={index === current ? 0 : -1}
                    draggable={false}
                    onClick={(event) => {
                      if (drag.current?.moved) event.preventDefault();
                    }}
                    className="block focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {content}
                  </Link>
                ) : (
                  content
                )}
              </div>
            );
          })}
        </div>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => go(current - 1)}
            className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground shadow transition-opacity hover:bg-background md:flex md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => go(current + 1)}
            className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground shadow transition-opacity hover:bg-background md:flex md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <div className="absolute right-2 top-1 flex sm:bottom-1 sm:top-auto">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Show slide ${index + 1} of ${count}`}
                aria-current={index === current ? "true" : undefined}
                onClick={() => go(index)}
                className="grid size-11 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 rounded-full shadow transition-all ${
                    index === current ? "w-6 bg-white" : "w-2 bg-white/80"
                  }`}
                />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
