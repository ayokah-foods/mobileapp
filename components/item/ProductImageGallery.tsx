"use client";

import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Play,
  X,
  ZoomIn,
} from "lucide-react";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import type { ListingImage } from "@/services/listings";
import { YouTubeVideo } from "@/components/common/YouTubeVideo";
import { youtubeVideoId } from "@/lib/youtube";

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
  const touchStartX = useRef<number | null>(null);
  const mediaItems = [
    ...orderedImages.map((image) => ({ type: "image" as const, image })),
    ...(videoUrl ? [{ type: "video" as const, url: videoUrl }] : []),
  ];
  const activeMedia = mediaItems[activeIndex];
  const activeImage =
    activeMedia?.type === "image" ? activeMedia.image : undefined;
  const canNavigate = mediaItems.length > 1;
  const youtubeId = activeMedia?.type === "video" ? youtubeVideoId(activeMedia.url) : null;

  const showImage = (index: number) => {
    setActiveIndex((index + mediaItems.length) % mediaItems.length);
    setIsZoomed(false);
  };

  const changeImage = (direction: -1 | 1) => {
    if (canNavigate) showImage(activeIndex + direction);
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
    if (!isViewerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsViewerOpen(false);
      if (event.key === "ArrowRight" && canNavigate) {
        setActiveIndex((index) => (index + 1) % mediaItems.length);
        setIsZoomed(false);
      }
      if (event.key === "ArrowLeft" && canNavigate) {
        setActiveIndex(
          (index) => (index - 1 + mediaItems.length) % mediaItems.length,
        );
        setIsZoomed(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canNavigate, isViewerOpen, mediaItems.length]);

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
    >
      <div
        className="group relative aspect-square overflow-hidden rounded-3xl border border-border bg-surface"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{ touchAction: "pan-y" }}
      >
        {activeImage ? (
          <>
            <button
              type="button"
              onClick={() => setIsViewerOpen(true)}
              aria-label={`Enlarge image of ${title}`}
              className="absolute inset-0 z-0 cursor-zoom-in"
            >
              <Image
                src={activeImage.url}
                alt={`${title}, image ${activeIndex + 1}`}
                fill
                loading="eager"
                sizes="(max-width: 768px) 100vw, 55vw"
                unoptimized
                draggable={false}
                className="object-contain p-2"
              />
            </button>
            <span className="pointer-events-none absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-border bg-background/90 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
              <ZoomIn size={15} aria-hidden="true" />
              Tap to zoom
            </span>
          </>
        ) : youtubeId ? (
          <div className="flex h-full w-full items-center justify-center bg-background">
            <YouTubeVideo
              videoId={youtubeId}
              title={`${title} ${kind} video`}
              className="aspect-video w-full max-w-xs bg-black"
            />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-background">
            <video
              src={activeMedia.type === "video" ? activeMedia.url : undefined}
              controls
              playsInline
              preload="metadata"
              className="max-h-48 w-full max-w-xs bg-black object-contain"
              aria-label={`${title} ${kind} video`}
            />
          </div>
        )}
        {canNavigate && (
          <>
            <button
              type="button"
              onClick={() => changeImage(-1)}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-sm transition hover:bg-background"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => changeImage(1)}
              aria-label="Next image"
              className="absolute right-3 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-sm transition hover:bg-background"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
            <span className="absolute left-3 top-3 z-10 rounded-full border border-border bg-background/90 px-3 py-1.5 text-xs font-semibold text-foreground">
              {activeIndex + 1} / {mediaItems.length}
            </span>
          </>
        )}
      </div>

      {canNavigate && (
        <div
          aria-label={`Choose ${kind} media`}
          className="mt-3 flex snap-x gap-2 overflow-x-auto pb-1"
        >
          {mediaItems.map((media, index) => (
            <button
              key={
                media.type === "image"
                  ? `${media.image.public_id ?? media.image.url}-${index}`
                  : `video-${media.url}`
              }
              type="button"
              onClick={() => showImage(index)}
              aria-label={
                media.type === "image"
                  ? `Show image ${index + 1} of ${title}`
                  : `Show ${kind} video for ${title}`
              }
              aria-current={index === activeIndex}
              className={`relative h-16 w-16 shrink-0 snap-start overflow-hidden rounded-xl border-2 bg-surface transition sm:h-20 sm:w-20 ${
                index === activeIndex
                  ? "border-primary"
                  : "border-border hover:border-primary/50"
              }`}
            >
              {media.type === "image" ? (
                <Image
                  src={media.image.url}
                  alt={`${title}, thumbnail image ${index + 1}`}
                  fill
                  sizes="80px"
                  unoptimized
                  draggable={false}
                  className="object-cover"
                />
              ) : youtubeId ? (
                <YouTubeVideo
                  videoId={youtubeId}
                  title={`${title} ${kind} video`}
                  className="h-full w-full bg-black"
                />
              ) : (
                <>
                  <Image
                    src="/logo.png"
                    alt="Àyòkáh logo"
                    fill
                    sizes="80px"
                    className="object-contain p-2 opacity-80"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-background/20 text-primary">
                    <Play
                      size={22}
                      fill="currentColor"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </span>
                </>
              )}
            </button>
          ))}
        </div>
      )}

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
          {canNavigate && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  changeImage(-1);
                }}
                aria-label="Previous image"
                className="absolute left-2 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-6"
              >
                <ChevronLeft size={24} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  changeImage(1);
                }}
                aria-label="Next image"
                className="absolute right-2 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-6"
              >
                <ChevronRight size={24} aria-hidden="true" />
              </button>
            </>
          )}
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
