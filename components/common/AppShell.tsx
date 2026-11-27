"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Header, type HeaderCategory } from "./Header";
import { useHeaderCategories } from "@/hooks/useHeaderCategories";
import { MobileFooterNav } from "./MobileFooterNav";
import { CookieConsent } from "./CookieConsent";
import { DesktopFooter } from "./DesktopFooter";
import { NotificationPrompt } from "./NotificationPrompt";
import { AnnouncementBanner } from "./AnnouncementBanner";

function MarketplaceHeader() {
  const router = useRouter();
  const { headerCategories } = useHeaderCategories();

  const handleSearch = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleNavigateCategory = (category: HeaderCategory) => {
    router.push(`/category/${category.slug}`);
  };

  return (
    <Header
      categories={headerCategories}
      onSearch={handleSearch}
      onNavigateCategory={handleNavigateCategory}
    />
  );
}

export interface AppShellProps {
  children: React.ReactNode;
  cartCount?: number;
  wishlistCount?: number;
}

export function AppShell({
  children,
  cartCount = 0,
  wishlistCount = 0,
}: AppShellProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AnnouncementBanner />
      <MarketplaceHeader />
      <main className="flex-1 w-full pb-24 md:pb-0">{children}</main>
      <DesktopFooter />
      <MobileFooterNav cartCount={cartCount} wishlistCount={wishlistCount} />
      <CookieConsent />
      <NotificationPrompt />
    </QueryClientProvider>
  );
}
