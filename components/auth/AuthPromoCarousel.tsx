"use client";

import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getActiveAuthPromoSlides } from "@/services/authPromoSlides";

const ROTATION_INTERVAL_MS = 7000;

export function AuthPromoCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const {
    data: slides = [],
    error,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["auth-promo-slides-active"],
    queryFn: ({ signal }) => getActiveAuthPromoSlides(signal),
    staleTime: 300_000,
  });

  useEffect(() => {
    if (error) {
      toast.error("Promo images could not be loaded. Please try again.");
    }
  }, [error]);

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, ROTATION_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const currentIndex = slides.length ? activeIndex % slides.length : 0;
  const activeSlide = slides[currentIndex];
  const showControls = slides.length > 1;
  const moveSlide = (direction: -1 | 1) => {
    setActiveIndex(
      (currentIndex + direction + slides.length) % slides.length,
    );
  };

  return (
    <aside
      className="auth-promo-panel"
      aria-label="Àyòkáh seller stories"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      {activeSlide ? (
        <div key={activeSlide.id} className="auth-promo-panel__slide">
          <Image
            src={activeSlide.image_url}
            alt={activeSlide.image_alt}
            fill
            sizes="(max-width: 760px) 100vw, 52vw"
            unoptimized
            className={`auth-promo-panel__image${
              activeSlide.image_mobile_url
                ? " auth-promo-panel__image--desktop"
                : ""
            }`}
          />
          {activeSlide.image_mobile_url && (
            <Image
              src={activeSlide.image_mobile_url}
              alt={activeSlide.image_alt}
              fill
              sizes="100vw"
              unoptimized
              className="auth-promo-panel__image auth-promo-panel__image--mobile"
            />
          )}
          <div className="auth-promo-panel__shade" aria-hidden="true" />
          <div className="auth-promo-panel__content">
            <div className="auth-promo-panel__copy">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/80">
                Made for makers and merchants
              </p>
              <h2 className="mt-4 max-w-xl font-heading text-3xl font-bold leading-tight text-primary-foreground sm:text-4xl lg:text-5xl">
                {activeSlide.title}
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-6 text-primary-foreground/90 sm:text-base">
                {activeSlide.description}
              </p>
            </div>
            {showControls && (
              <div className="auth-promo-panel__controls">
                <div className="flex items-center gap-2">
                  {slides.map((slide, index) => (
                    <button
                      key={slide.id}
                      type="button"
                      aria-label={`Show slide ${index + 1} of ${slides.length}`}
                      aria-current={index === currentIndex ? "true" : undefined}
                      onClick={() => setActiveIndex(index)}
                      className={`auth-promo-panel__dot${
                        index === currentIndex
                          ? " auth-promo-panel__dot--active"
                          : ""
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous slide"
                    onClick={() => moveSlide(-1)}
                    className="auth-promo-panel__arrow"
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next slide"
                    onClick={() => moveSlide(1)}
                    className="auth-promo-panel__arrow"
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="auth-promo-panel__content auth-promo-panel__fallback">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/80">
            Àyòkáh · from the roots
          </p>
          <div className="auth-promo-panel__copy">
            <h2 className="max-w-xl font-heading text-3xl font-bold leading-tight text-primary-foreground sm:text-4xl lg:text-5xl">
              Give your work a wider place to be discovered.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-primary-foreground/90 sm:text-base">
              Bring the products or services you are proud of to a marketplace
              made for African creativity and the communities around it.
            </p>
          </div>
          {error ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-primary-foreground/30 bg-secondary/40 p-3 text-sm text-primary-foreground"
            >
              <span>We could not load the latest seller images.</span>
              <button
                type="button"
                onClick={() => void refetch()}
                className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-primary-foreground/40 px-3 font-semibold transition-colors hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:outline-primary-foreground"
              >
                <RotateCw size={15} aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : isPending ? (
            <p className="text-xs text-primary-foreground/70">
              Loading seller stories…
            </p>
          ) : null}
        </div>
      )}
    </aside>
  );
}
