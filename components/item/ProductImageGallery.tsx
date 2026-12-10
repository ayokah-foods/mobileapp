"use client";

import Image from "next/image";
import { ImageOff, X, ZoomIn } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type TouchEvent,
  type UIEvent,
} from "react";
import type { ListingImage } from "@/services/listings";
import { YouTubeVideo } from "@/components/common/YouTubeVideo";
import { youtubeVideoId } from "@/lib/youtube";

const GALLERY_ROTATION_INTERVAL_MS = 5000;

interface ProductImageGalleryProps {
  title: string;
  images: ListingImage[];
  videoUrl?: string | null;
  kind?: "product" | "service";
}

export function ProductImageGallery({
  title,
  images,
  videoUrl,
  kind = "product",
}: ProductImageGalleryProps) {
  const orderedImages = [
    ...images.filter((image) => image.is_primary),
    ...images.filter((image) => !image.is_primary),
  ];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMouseDragging, setIsMouseDragging] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const mouseDragStart = useRef<{ x: number; scrollLeft: number } | null>(null);
  const didMouseDrag = useRef(false);
  const suppressClick = useRef(false);
  const mediaItems = [
    ...orderedImages.map((image) => ({ type: "image" as const, image })),
    ...(videoUrl ? [{ type: "video" as const, url: videoUrl }] : []),
  ];
  const mediaCount = mediaItems.length;
  const activeMedia = mediaItems[activeIndex];
  const activeImage =
    activeMedia?.type === "image" ? activeMedia.image : undefined;
  const canNavigate = mediaItems.length > 1;

  const showImage = useCallback(
    (index: number) => {
      if (mediaCount === 0) return;
      const nextIndex = (index + mediaCount) % mediaCount;
      setActiveIndex(nextIndex);
      const carousel = carouselRef.current;
      const slide = carousel?.children.item(nextIndex);
      if (carousel && slide) {
        const carouselRect = carousel.getBoundingClientRect();
        const slideRect = slide.getBoundingClientRect();
        const slideCenter =
          slideRect.left -
          carouselRect.left +
          carousel.scrollLeft +
          slideRect.width / 2;
        carousel.scrollTo({
          left: slideCenter - carousel.clientWidth / 2,
          behavior: "smooth",
        });
      }
      setIsZoomed(false);
    },
    [mediaCount, setIsZoomed],
  );

  const changeImage = useCallback(
    (direction: -1 | 1) => {
      if (canNavigate) showImage(activeIndex + direction);
    },
    [activeIndex, canNavigate, showImage],
  );

  const handleCarouselScroll = (event: UIEvent<HTMLDivElement>) => {
    const carousel = event.currentTarget;
    if (carousel.clientWidth === 0) return;
    const carouselCenter =
      carousel.getBoundingClientRect().left + carousel.clientWidth / 2;
    let nearestIndex = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;
    Array.from(carousel.children).forEach((slide, index) => {
      const slideRect = slide.getBoundingClientRect();
      const distance = Math.abs(
        slideRect.left + slideRect.width / 2 - carouselCenter,
      );
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    });
    setActiveIndex((current) => {
      return current === nearestIndex ? current : nearestIndex;
    });
    setIsZoomed(false);
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !canNavigate) return;
    if (
      event.target instanceof HTMLElement &&
      event.target.closest("video, iframe")
    ) {
      return;
    }
    mouseDragStart.current = {
      x: event.clientX,
      scrollLeft: event.currentTarget.scrollLeft,
    };
    didMouseDrag.current = false;
  };

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const dragStart = mouseDragStart.current;
    if (!dragStart) return;
    const delta = event.clientX - dragStart.x;
    if (Math.abs(delta) < 4) return;
    event.preventDefault();
    didMouseDrag.current = true;
    setIsMouseDragging(true);
    event.currentTarget.scrollLeft = dragStart.scrollLeft - delta;
  };

  const handleMouseDragEnd = () => {
    mouseDragStart.current = null;
    setIsMouseDragging(false);
    if (didMouseDrag.current) {
      suppressClick.current = true;
      window.requestAnimationFrame(() => {
        suppressClick.current = false;
      });
    }
    didMouseDrag.current = false;
  };

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!suppressClick.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick.current = false;
  };

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    const startX = touchStartX.current;
    const endX = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (startX === null || endX === undefined || Math.abs(endX - startX) < 45) {
      return;
    }
    changeImage(endX < startX ? 1 : -1);
  };

  useEffect(() => {
    if (
      orderedImages.length < 2 ||
      activeIndex >= orderedImages.length ||
      isViewerOpen ||
      isPaused ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setTimeout(
      () => showImage((activeIndex + 1) % orderedImages.length),
      GALLERY_ROTATION_INTERVAL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [activeIndex, isPaused, isViewerOpen, orderedImages.length, showImage]);

  useEffect(() => {
    if (!isViewerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsViewerOpen(false);
      if (event.key === "ArrowRight" && canNavigate) {
        showImage(activeIndex + 1);
      }
      if (event.key === "ArrowLeft" && canNavigate) {
        showImage(activeIndex - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, canNavigate, isViewerOpen, showImage]);

  if (!activeMedia) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-3xl bg-surface text-muted">
        <ImageOff size={42} aria-hidden="true" />
        <span className="sr-only">No {kind} images available</span>
      </div>
    );
  }

  return (
    <section
      aria-label={`${kind === "service" ? "Service" : "Product"} images`}
      className="w-full min-w-0"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="group relative">
        <div
          ref={carouselRef}
          role="region"
          aria-roledescription="carousel"
          aria-label={`${kind === "service" ? "Service" : "Product"} media`}
          onScroll={handleCarouselScroll}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseDragEnd}
          onMouseLeave={handleMouseDragEnd}
          onClickCapture={handleClickCapture}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          onTouchCancel={() => setIsPaused(false)}
          className={[
            "relative flex aspect-square w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden",
            "rounded-3xl border border-border bg-surface scroll-smooth select-none",
            "[&::-webkit-scrollbar]:hidden",
            canNavigate
              ? isMouseDragging
                ? "cursor-grabbing"
                : "cursor-grab"
              : "",
          ].join(" ")}
          style={{ touchAction: "pan-x pan-y", scrollbarWidth: "none" }}
        >
          {mediaItems.map((media, index) => {
            const mediaYoutubeId =
              media.type === "video" ? youtubeVideoId(media.url) : null;

            return (
              <div
                key={
                  media.type === "image"
                    ? `${media.image.public_id ?? media.image.url}-${index}`
                    : `video-${media.url}`
                }
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${mediaItems.length}`}
                className={[
                  "relative h-full shrink-0 snap-center",
                  canNavigate
                    ? "w-[84%] first:ml-[8%] last:mr-[8%]"
                    : "w-full",
                ].join(" ")}
              >
                {media.type === "image" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsViewerOpen(true)}
                      aria-label={`Enlarge image ${index + 1} of ${title}`}
                      className="absolute inset-0 z-0 cursor-zoom-in"
                    >
                      <Image
                        src={media.image.url}
                        alt={`${title}, image ${index + 1}`}
                        fill
                        loading={index === 0 ? "eager" : "lazy"}
                        sizes="(max-width: 768px) 100vw, 55vw"
                        unoptimized
                        draggable={false}
                        className="object-contain p-2 rounded-sm!"
                      />
                    </button>
                  </>
                ) : mediaYoutubeId ? (
                  <div className="flex h-full w-full items-center justify-center bg-background">
                    <YouTubeVideo
                      videoId={mediaYoutubeId}
                      title={`${title} ${kind} video`}
                      className="aspect-video w-full max-w-xs bg-black"
                    />
                  </div>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-background">
                    <video
                      src={media.url}
                      controls
                      playsInline
                      preload="metadata"
                      className="max-h-48 w-full max-w-xs bg-black object-contain"
                      aria-label={`${title} ${kind} video`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {canNavigate && (
          <>
            <span className="pointer-events-none absolute bottom-3 left-1/2 z-10 inline-flex -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-background/90 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
              {activeIndex < mediaItems.length - 1 ? (
                <> Swipe left to see more</>
              ) : (
                "Swipe right to go back"
              )}
            </span>
          </>
        )}
      </div>

      {isViewerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} image viewer`}
          className="fixed inset-0 z-80 flex items-center justify-center bg-black/95 p-3 sm:p-8"
          onClick={() => setIsViewerOpen(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          style={{ touchAction: "pan-y" }}
        >
          <button
            type="button"
            onClick={() => setIsViewerOpen(false)}
            aria-label="Close image viewer"
            className="absolute right-4 top-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X size={22} aria-hidden="true" />
          </button>
          {activeImage && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setIsZoomed((zoomed) => !zoomed);
              }}
              aria-label={isZoomed ? "Zoom out" : "Zoom in"}
              className="absolute bottom-4 right-4 z-20 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20"
            >
              {isZoomed ? "Zoom out" : "Zoom in"}
            </button>
          )}
          <div
            className="relative h-full w-full max-w-6xl overflow-auto"
            onClick={(event) => event.stopPropagation()}
          >
            {activeImage ? (
              <div
                className={`relative h-full min-h-[50vh] w-full transition-transform duration-200 ${
                  isZoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"
                }`}
                onDoubleClick={() => setIsZoomed((zoomed) => !zoomed)}
              >
                <Image
                  src={activeImage.url}
                  alt={`${title}, image ${activeIndex + 1}`}
                  fill
                  sizes="100vw"
                  unoptimized
                  draggable={false}
                  className="object-contain"
                />
              </div>
            ) : (
              <video
                src={activeMedia.type === "video" ? activeMedia.url : undefined}
                controls
                autoPlay
                playsInline
                className="h-full w-full object-contain"
                aria-label={`${title} ${kind} video`}
              />
            )}
          </div>
          {canNavigate && (
            <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm text-white/80">
              {activeIndex + 1} / {mediaItems.length}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
