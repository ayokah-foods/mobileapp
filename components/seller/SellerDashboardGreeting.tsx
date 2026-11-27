"use client";

import { useSyncExternalStore } from "react";

function getTimeGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function subscribeToClock(onChange: () => void): () => void {
  const timer = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
}

function getCurrentGreeting(): string {
  return getTimeGreeting(new Date());
}

function getServerGreeting(): null {
  return null;
}

export default function SellerDashboardGreeting({
  userName,
}: {
  userName: string;
}) {
  const greeting = useSyncExternalStore(
    subscribeToClock,
    getCurrentGreeting,
    getServerGreeting,
  );

  const name = userName.trim();

  return (
    <header className="space-y-2">
      <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {greeting && name
          ? `${greeting}, ${name}!`
          : "Welcome to your dashboard"}
      </h1>
    </header>
  );
}
