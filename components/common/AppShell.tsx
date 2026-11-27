"use client";

import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { Header, type HeaderCategory } from "./Header";
import { useHeaderCategories } from "@/hooks/useHeaderCategories";
import { MobileFooterNav } from "./MobileFooterNav";
import { CookieConsent } from "./CookieConsent";
import { DesktopFooter } from "./DesktopFooter";
import { NotificationPrompt } from "./NotificationPrompt";
import { AnnouncementBanner } from "./AnnouncementBanner";
import { NativeOAuthRedirectHandler } from "@/components/auth/NativeOAuthRedirectHandler";

const MARKETPLACE_SHELL_EXCLUDED_PATHS = [
  "/become-a-seller",
  "/seller-fees",
  "/onboarding",
  "/login",
  "/register",
  "/callback",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/forget-password",
  "/reset-password",
  "/verify-otp",
  "/confirm-otp",
  "/verify-email",
  "/confirm-email",
  "/dashboard",
  "/seller",
  "/account",
  "/admin",
];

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
  const pathname = usePathname();
  const isStandalonePage = MARKETPLACE_SHELL_EXCLUDED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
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
      <NativeOAuthRedirectHandler />
      {!isStandalonePage && (
        <>
          <AnnouncementBanner />
          <MarketplaceHeader />
        </>
      )}
      <main
        className={`flex-1 w-full ${
          isStandalonePage ? "" : "pb-24 md:pb-0"
        }`}
      >
        {children}
      </main>
      {!isStandalonePage && (
        <>
          <DesktopFooter />
          <MobileFooterNav cartCount={cartCount} wishlistCount={wishlistCount} />
          <NotificationPrompt />
        </>
      )}
      <CookieConsent />
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "var(--background)",
            color: "var(--foreground)",
            border: "1px solid var(--border)",
          },
        }}
      />
    </QueryClientProvider>
  );
}
