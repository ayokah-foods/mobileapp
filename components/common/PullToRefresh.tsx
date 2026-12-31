"use client";

import { useEffect, useRef, useState } from "react";

const PULL_THRESHOLD = 72;
const MAX_PULL_DISTANCE = 96;

export function PullToRefresh() {
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const activeRef = useRef(false);
  const cancelledRef = useRef(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const isBlockedTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest(
          '[data-no-pull-refresh], [role="dialog"], [aria-modal="true"]',
        ),
      );
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (
        refreshing ||
        event.touches.length !== 1 ||
        window.scrollY > 0 ||
        isBlockedTarget(event.target)
      ) {
        activeRef.current = false;
        return;
      }

      startXRef.current = event.touches[0].clientX;
      startYRef.current = event.touches[0].clientY;
      activeRef.current = true;
      cancelledRef.current = false;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!activeRef.current || cancelledRef.current || refreshing) return;

      const touch = event.touches[0];
      const deltaX = touch.clientX - startXRef.current;
      const deltaY = touch.clientY - startYRef.current;

      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 12) {
        activeRef.current = false;
        cancelledRef.current = true;
        setPullDistance(0);
        return;
      }

      if (deltaY <= 0 || window.scrollY > 0) {
        setPullDistance(0);
        return;
      }

      if (event.cancelable) event.preventDefault();
      const resistedDistance = Math.min(
        MAX_PULL_DISTANCE,
        deltaY * 0.55,
      );
      setPullDistance(resistedDistance);
    };

    const handleTouchEnd = () => {
      if (!activeRef.current || cancelledRef.current || refreshing) {
        activeRef.current = false;
        return;
      }

      activeRef.current = false;
      if (pullDistance >= PULL_THRESHOLD) {
        setRefreshing(true);
        setPullDistance(MAX_PULL_DISTANCE);
        window.setTimeout(() => window.location.reload(), 120);
      } else {
        setPullDistance(0);
      }
    };

    const handleTouchCancel = () => {
      activeRef.current = false;
      cancelledRef.current = true;
      setPullDistance(0);
    };

    document.addEventListener("touchstart", handleTouchStart, {
      passive: true,
    });
    document.addEventListener("touchmove", handleTouchMove, {
      passive: false,
    });
    document.addEventListener("touchend", handleTouchEnd, { passive: true });
    document.addEventListener("touchcancel", handleTouchCancel, {
      passive: true,
    });

    return () => {
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
      document.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [pullDistance, refreshing]);

  const indicatorOffset = refreshing
    ? 12
    : Math.min(pullDistance, MAX_PULL_DISTANCE) - 52;

  return (
    <div
      aria-live="polite"
      role="status"
      aria-label={refreshing ? "Refreshing" : "Pull to refresh"}
      className="pointer-events-none fixed inset-x-0 z-[9999] flex justify-center"
      style={{
        top: "calc(env(safe-area-inset-top) + 12px)",
        opacity: refreshing || pullDistance > 8 ? 1 : 0,
        transform: `translateY(${indicatorOffset}px)`,
        transition:
          refreshing || pullDistance === 0
            ? "transform 180ms ease, opacity 180ms ease"
            : "opacity 120ms ease",
      }}
    >
      <div className="flex size-11 items-center justify-center rounded-full border border-black/10 bg-background shadow-lg">
        {refreshing ? (
          <span
            aria-hidden="true"
            className="size-5 animate-spin rounded-full border-2 border-primary/30 border-t-primary"
          />
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5 text-primary"
            style={{
              transform: `rotate(${pullDistance >= PULL_THRESHOLD ? 180 : 0}deg)`,
              transition: "transform 120ms ease",
            }}
          >
            
            <path d="M12 5v14" />
            <path d="m18 13-6 6-6-6" />
          </svg>
        )}
      </div>
    </div>
  );
}
