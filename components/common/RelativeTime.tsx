"use client";

import { useSyncExternalStore } from "react";
import { formatRelativeTime } from "@/lib/relativeTime";

function currentDay() {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getTimezoneOffset()}`;
}

function subscribeToDayChange(notify: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  function schedule() {
    clearTimeout(timer);
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(() => {
      notify();
      schedule();
    }, tomorrow.getTime() - now.getTime() + 50);
  }
  function onVisibilityChange() {
    if (document.visibilityState === "visible") {
      notify();
      schedule();
    }
  }
  schedule();
  document.addEventListener("visibilitychange", onVisibilityChange);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
}

export function RelativeTime({ value, className }: { value: string; className?: string }) {
  const day = useSyncExternalStore(subscribeToDayChange, currentDay, () => "");
  const valid = !Number.isNaN(new Date(value).getTime());
  return (
    <time className={className} dateTime={valid ? value : undefined}>
      {day ? formatRelativeTime(value) : null}
    </time>
  );
}
