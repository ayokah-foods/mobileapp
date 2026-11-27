"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ListingImage } from "@/services/listings";

interface ListingGalleryProps {
  images: ListingImage[];
  title: string;
}

export function ListingGallery({ images, title }: ListingGalleryProps) {
  const galleryImages = [...images]
    .filter((image) => image.url)
    .sort(
      (left, right) =>
        Number(Boolean(right.is_primary)) - Number(Boolean(left.is_primary)),
    );
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOffset, setZoomOffset] = useState({ x: 0, y: 0 });
  const swipeStart = useRef<number | null>(null);
  const panStart = useRef<{
    x: number;
    y: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const showImage = (index: number) => {
    setActiveIndex((index + galleryImages.length) % galleryImages.length);
    setIsZoomed(false);
    setZoomOffset({ x: 0, y: 0 });
  };

  const closePreview = () => {
    setIsPreviewOpen(false);
    setIsZoomed(false);
    setZoomOffset({ x: 0, y: 0 });
  };

  const handleSwipeStart = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    swipeStart.current = event.clientX;
  };

  const handleSwipeEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (swipeStart.current === null) return;
    const distance = event.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(distance) < 45 || galleryImages.length < 2) return;
    showImage(activeIndex + (distance < 0 ? 1 : -1));
  };

  const handlePreviewPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!isZoomed) {
      handleSwipeStart(event);
      return;
    }

    panStart.current = {
      x: event.clientX,
      y: event.clientY,
      offsetX: zoomOffset.x,
      offsetY: zoomOffset.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePreviewPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isZoomed || !panStart.current) return;
    const maxX = event.currentTarget.clientWidth * 0.4;
    const maxY = event.currentTarget.clientHeight * 0.4;
    setZoomOffset({
      x: Math.max(
        -maxX,
        Math.min(
          maxX,
          panStart.current.offsetX + event.clientX - panStart.current.x,
        ),
      ),
      y: Math.max(
        -maxY,
        Math.min(
          maxY,
          panStart.current.offsetY + event.clientY - panStart.current.y,
        ),
      ),
    });
  };

  const handlePreviewPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (isZoomed) {
      panStart.current = null;
      return;
    }
    handleSwipeEnd(event);
  };

  useEffect(() => {
    if (!isPreviewOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsPreviewOpen(false);
        setIsZoomed(false);
        setZoomOffset({ x: 0, y: 0 });
      }
      if (event.key === "ArrowRight" && galleryImages.length > 1) {
        setActiveIndex((current) => (current + 1) % galleryImages.length);
        setIsZoomed(false);
        setZoomOffset({ x: 0, y: 0 });
      }
      if (event.key === "ArrowLeft" && galleryImages.length > 1) {
        setActiveIndex(
          (current) =>
            (current - 1 + galleryImages.length) % galleryImages.length,
        );
        setIsZoomed(false);
        setZoomOffset({ x: 0, y: 0 });
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [galleryImages.length, isPreviewOpen]);

  if (!galleryImages.length) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-3xl border border-border bg-surface text-muted">
        <ImageOff size={44} aria-hidden="true" />
        <span className="sr-only">No images available for {title}</span>
      </div>
    );
  }

  const activeImage = galleryImages[activeIndex];

  return (
    <section aria-label={`${title} photos`} className="min-w-0">
      <div
        className="relative aspect-square touch-pan-y overflow-hidden rounded-3xl border border-border bg-surface"
        onPointerDown={handleSwipeStart}
        onPointerUp={handleSwipeEnd}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
      >
        <Image
          src={activeImage.url}
          alt={`${title}, image ${activeIndex + 1}`}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 55vw"
          unoptimized
          draggable={false}
          className="select-none object-contain"
        />
        <button
          type="button"
          aria-label="Open image preview"
          onClick={() => setIsPreviewOpen(true)}
          className="absolute bottom-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-sm transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Maximize2 size={18} aria-hidden="true" />
        </button>
        {galleryImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => showImage(activeIndex - 1)}
              aria-label="Show previous image"
              className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-sm transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => showImage(activeIndex + 1)}
              aria-label="Show next image"
              className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-sm transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
            <span className="absolute bottom-3 left-3 rounded-full bg-background/90 px-3 py-1 text-xs font-medium text-foreground">
              {activeIndex + 1} / {galleryImages.length}
            </span>
          </>
        )}
      </div>

      {galleryImages.length > 1 && (
        <div
          aria-label="Choose a product image"
          className="mt-3 flex gap-2 overflow-x-auto pb-2"
        >
          {galleryImages.map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              type="button"
              onClick={() => showImage(index)}
              aria-label={`Show image ${index + 1}`}
              aria-pressed={index === activeIndex}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-surface focus-visible:outline-2 focus-visible:outline-primary sm:h-20 sm:w-20 ${
                index === activeIndex ? "border-primary" : "border-border"
              }`}
            >
              <Image
                src={image.url}
                alt=""
                fill
                sizes="80px"
                unoptimized
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {isPreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} image preview`}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-3 sm:p-6"
          onPointerDown={handlePreviewPointerDown}
          onPointerMove={handlePreviewPointerMove}
          onPointerUp={handlePreviewPointerUp}
          onPointerCancel={() => {
            swipeStart.current = null;
            panStart.current = null;
          }}
        >
          <button
            type="button"
            onClick={closePreview}
            aria-label="Close image preview"
            className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
          >
            <X size={22} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsZoomed((current) => !current);
              setZoomOffset({ x: 0, y: 0 });
            }}
            aria-label={isZoomed ? "Zoom out" : "Zoom in"}
            className="absolute right-4 top-18 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
          >
            {isZoomed ? (
              <ZoomOut size={21} aria-hidden="true" />
            ) : (
              <ZoomIn size={21} aria-hidden="true" />
            )}
          </button>

          <div className="relative h-[min(82vh,900px)] w-[min(92vw,1200px)] overflow-hidden">
            <Image
              key={activeImage.url}
              src={activeImage.url}
              alt={`${title}, image ${activeIndex + 1}`}
              fill
              sizes="92vw"
              unoptimized
              draggable={false}
              className={`select-none object-contain ${
                isZoomed ? "cursor-grab" : "cursor-zoom-in"
              }`}
              style={{
                transform: isZoomed
                  ? `translate(${zoomOffset.x}px, ${zoomOffset.y}px) scale(1.8)`
                  : undefined,
              }}
            />
          </div>

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => showImage(activeIndex - 1)}
                aria-label="Show previous image"
                className="absolute left-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white sm:left-6"
              >
                <ChevronLeft size={24} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => showImage(activeIndex + 1)}
                aria-label="Show next image"
                className="absolute right-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white sm:right-6"
              >
                <ChevronRight size={24} aria-hidden="true" />
              </button>
              <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm text-white">
                {activeIndex + 1} / {galleryImages.length}
              </span>
            </>
          )}
        </div>
      )}
    </section>
  );
}
