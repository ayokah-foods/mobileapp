"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MessagesSquare, X } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { Header, type HeaderCategory } from "./Header";
import { useHeaderCategories } from "@/hooks/useHeaderCategories";
import { MobileFooterNav } from "./MobileFooterNav";
import { CookieConsent } from "./CookieConsent";
import { DesktopFooter } from "./DesktopFooter";
import { NotificationPrompt } from "./NotificationPrompt";
import { AnnouncementBanner } from "./AnnouncementBanner";
import { PwaInstallPrompt } from "./PwaInstallPrompt";
import { VisitorRouteTracker } from "./VisitorRouteTracker";
import { GoogleAnalytics } from "./GoogleAnalytics";
import { useEngagementPromptState } from "@/hooks/useEngagementPromptState";
import { NativeOAuthRedirectHandler } from "@/components/auth/NativeOAuthRedirectHandler";
import { NativeChatNotifications } from "@/components/chat/NativeChatNotifications";
import { buildWhatsAppSupportUrl } from "@/lib/whatsappSupport";
import { buildSharedCartUrl } from "@/lib/sharedCart";
import type { CartLine } from "@/services/commerce";
import {
  CHECKOUT_SUPPORT_NUDGE_EVENT,
  checkoutSupportNudgeMessages,
  type CheckoutSupportNudgeKind,
} from "@/lib/checkoutSupportNudge";
import { fetchPublicListings } from "@/services/listings";
import { recordSearchDemand } from "@/services/searchDemands";
import {
  MarketplaceCommerceProvider,
  useMarketplaceCommerce,
} from "@/hooks/useMarketplaceCommerce";
import { logout } from "@/services/auth";
import { clearAuthSession } from "@/services/authSession";
import { serviceChatEnabled } from "@/services/serviceChat";
import { PUSH_TOKEN_KEY, resumeChatAccountBindings, suspendChatAccountBindings, withChatDeviceLock } from "@/services/serviceChatNotifications";

const MARKETPLACE_SHELL_EXCLUDED_PATHS = [
  "/become-a-seller",
  "/seller-fees",
  "/christmas-hampers",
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
  "/admin",
];
const WHATSAPP_POSITION_KEY = "ayokah:whatsapp-support-position";
const WHATSAPP_FAB_SIZE = 56;
const WHATSAPP_VIEWPORT_GAP = 8;

interface FloatingPosition {
  left: number;
  top: number;
}

interface FloatingDrag {
  pointerId: number;
  startX: number;
  startY: number;
  initialLeft: number;
  initialTop: number;
  moved: boolean;
}

function clampFloatingPosition(left: number, top: number): FloatingPosition {
  return {
    left: Math.max(
      WHATSAPP_VIEWPORT_GAP,
      Math.min(
        left,
        Math.max(
          WHATSAPP_VIEWPORT_GAP,
          window.innerWidth - WHATSAPP_FAB_SIZE - WHATSAPP_VIEWPORT_GAP,
        ),
      ),
    ),
    top: Math.max(
      WHATSAPP_VIEWPORT_GAP,
      Math.min(
        top,
        Math.max(
          WHATSAPP_VIEWPORT_GAP,
          window.innerHeight - WHATSAPP_FAB_SIZE - WHATSAPP_VIEWPORT_GAP,
        ),
      ),
    ),
  };
}

async function triggerCheckoutSupportFeedback(
  kind: CheckoutSupportNudgeKind,
  message: string,
) {
  if (Capacitor.isNativePlatform()) {
    const [{ Haptics, NotificationType }, { LocalNotifications }] =
      await Promise.all([
        import("@capacitor/haptics"),
        import("@capacitor/local-notifications"),
      ]);
    await Haptics.notification({ type: NotificationType.Warning });
    const permissions = await LocalNotifications.checkPermissions();
    if (permissions.display === "granted") {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.trunc(Date.now() % 2_147_483_647),
            title: "Checkout support",
            body: message,
            schedule: { at: new Date(Date.now() + 250) },
          },
        ],
      });
    }
    return;
  }

  if (
    "Notification" in window &&
    window.Notification.permission === "granted"
  ) {
    new window.Notification("Checkout support", {
      body: message,
      tag: `checkout-support-${kind}`,
    });
  }
  navigator.vibrate?.([140, 70, 140]);
}

function MarketplaceHeader({
  fallbackCartCount,
  fallbackWishlistCount,
}: {
  fallbackCartCount: number;
  fallbackWishlistCount: number;
}) {
  const router = useRouter();
  const { headerCategories } = useHeaderCategories();
  const { cartCount, wishlistCount, isAuthenticated, currentUser } =
    useMarketplaceCommerce();

  const handleLogout = async () => {
    suspendChatAccountBindings();
    let serverLogoutFailed = false;
    try {
      await withChatDeviceLock(async ({ unbindAccount }) => {
        const token = window.localStorage.getItem(PUSH_TOKEN_KEY);
        if (token) await unbindAccount(token, currentUser?.id);
        try {
          await logout();
        } catch (error) {
          if (serviceChatEnabled) throw error;
          serverLogoutFailed = true;
        }
        await clearAuthSession();
      });
    } catch (error) {
      resumeChatAccountBindings();
      console.error("Could not complete sign-out.", error);
      toast.error("Could not complete sign-out. Check your connection and try again.");
      return;
    }
    router.replace("/");
    router.refresh();

    if (serverLogoutFailed) {
      toast.error(
        "You’re signed out on this device, but the server could not confirm logout.",
      );
    } else {
      toast.success("You’re signed out.");
    }
  };

  const handleSearch = async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;

    let listing;
    try {
      const { items } = await fetchPublicListings({ search: trimmed, limit: 1 });
      listing = items[0];
    } catch (error) {
      console.error("Could not search public listings.", error);
      toast.error("Search failed. Please try again.");
      return;
    }

    try {
      await recordSearchDemand(trimmed, listing?.id ?? null);
    } catch (error) {
      console.error("Could not save search demand for admin review.", error);
      toast.error("We couldn't save this search for admin review.");
    }

    if (!listing) {
      toast.error(`No items found for "${trimmed}". Try another search.`);
      return;
    }

    router.push(`/item/${encodeURIComponent(listing.slug)}`);
  };

  const handleNavigateCategory = (category: HeaderCategory) => {
    router.push(`/category/${category.slug}`);
  };

  return (
    <Header
      categories={headerCategories}
      cartCount={Math.max(cartCount, fallbackCartCount)}
      wishlistCount={Math.max(wishlistCount, fallbackWishlistCount)}
      isAuthenticated={isAuthenticated}
      userName={currentUser?.name}
      userRole={currentUser?.role}
      onLogout={handleLogout}
      onSearch={handleSearch}
      onNavigateCategory={handleNavigateCategory}
    />
  );
}

function MarketplaceLayout({
  children,
  isStandalonePage,
  pathname,
  fallbackCartCount,
  fallbackWishlistCount,
}: {
  children: React.ReactNode;
  isStandalonePage: boolean;
  pathname: string;
  fallbackCartCount: number;
  fallbackWishlistCount: number;
}) {
  const commerce = useMarketplaceCommerce();
  const promptState = useEngagementPromptState(pathname);
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isChristmasHamperCampaign = pathname === "/christmas-hampers";

  return (
    <>
      <NativeOAuthRedirectHandler />
      <NativeChatNotifications />
      <VisitorRouteTracker />
      <GoogleAnalytics />
      {!isStandalonePage && (
        <>
          <AnnouncementBanner />
          <MarketplaceHeader
            fallbackCartCount={fallbackCartCount}
            fallbackWishlistCount={fallbackWishlistCount}
          />
        </>
      )}
      <main
        className={`flex-1 w-full ${
          isStandalonePage ? "" : "pb-24 md:pb-0"
        }`}
      >
        {children}
      </main>
      {!isAdminRoute && !isChristmasHamperCampaign && (
        <WhatsAppSupportFab
          pathname={pathname}
          cartCount={commerce.cartCount}
          cartItems={commerce.cartItems}
        />
      )}
      {!isStandalonePage && (
        <>
          <DesktopFooter />
          <MobileFooterNav
            cartCount={Math.max(commerce.cartCount, fallbackCartCount)}
            wishlistCount={Math.max(
              commerce.wishlistCount,
              fallbackWishlistCount,
            )}
          />
        </>
      )}
      <CookieConsent />
      <PwaInstallPrompt promptReady={promptState.installReady} />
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
      {!isStandalonePage && promptState.privacyChosen && (
        <NotificationPrompt
          autoPromptReady={promptState.notificationReady}
        />
      )}
    </>
  );
}

function CheckoutSupportPrompt({
  onNudge,
}: {
  onNudge: () => void;
}) {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleCheckoutSupportNudge = (event: Event) => {
      const kind = (event as CustomEvent<CheckoutSupportNudgeKind>).detail;
      if (kind !== "shipping" && kind !== "payment") return;
      const nextMessage = checkoutSupportNudgeMessages[kind];
      setMessage(nextMessage);
      onNudge();
      void triggerCheckoutSupportFeedback(kind, nextMessage).catch(
        (error: unknown) => {
          console.warn(
            "Checkout support feedback could not be triggered.",
            error,
          );
        },
      );
    };

    window.addEventListener(
      CHECKOUT_SUPPORT_NUDGE_EVENT,
      handleCheckoutSupportNudge,
    );
    return () => {
      window.removeEventListener(
        CHECKOUT_SUPPORT_NUDGE_EVENT,
        handleCheckoutSupportNudge,
      );
    };
  }, [onNudge]);

  if (!message) return null;

  return (
    <div className="ayokah-wa-support-prompt" role="status" aria-live="polite">
      <p>{message}</p>
      <button
        type="button"
        onClick={() => setMessage(null)}
        aria-label="Dismiss support message"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

function WhatsAppSupportFab({
  pathname,
  cartCount,
  cartItems,
}: {
  pathname: string;
  cartCount: number;
  cartItems: CartLine[];
}) {
  const defaultHref = buildWhatsAppSupportUrl({ pathname, cartCount });
  const [position, setPosition] = useState<FloatingPosition | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isCheckoutNudging, setIsCheckoutNudging] = useState(false);
  const dragRef = useRef<FloatingDrag | null>(null);
  const draggedRef = useRef(false);
  const positionRef = useRef<FloatingPosition | null>(null);
  const isCheckoutPage = pathname === "/checkout";
  const nudgeTimerRef = useRef<number | null>(null);

  const handleCheckoutNudge = useCallback(() => {
    setIsCheckoutNudging(true);
    if (nudgeTimerRef.current !== null) {
      window.clearTimeout(nudgeTimerRef.current);
    }
    nudgeTimerRef.current = window.setTimeout(() => {
      setIsCheckoutNudging(false);
    }, 1400);
  }, []);

  useEffect(
    () => () => {
      if (nudgeTimerRef.current !== null) {
        window.clearTimeout(nudgeTimerRef.current);
      }
    },
    [],
  );

  const persistPosition = (nextPosition: FloatingPosition) => {
    positionRef.current = nextPosition;
    setPosition(nextPosition);
    try {
      window.localStorage.setItem(
        WHATSAPP_POSITION_KEY,
        JSON.stringify(nextPosition),
      );
    } catch (error) {
      console.error("Could not save WhatsApp button position.", error);
    }
  };

  useEffect(() => {
    let frameId: number | null = null;
    try {
      const savedPosition = window.localStorage.getItem(WHATSAPP_POSITION_KEY);
      if (!savedPosition) return;
      const parsed: unknown = JSON.parse(savedPosition);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "left" in parsed &&
        "top" in parsed &&
        typeof parsed.left === "number" &&
        Number.isFinite(parsed.left) &&
        typeof parsed.top === "number" &&
        Number.isFinite(parsed.top)
      ) {
        const restoredPosition = clampFloatingPosition(
          parsed.left,
          parsed.top,
        );
        frameId = window.requestAnimationFrame(() => {
          positionRef.current = restoredPosition;
          setPosition(restoredPosition);
        });
      }
    } catch (error) {
      console.error("Could not restore WhatsApp button position.", error);
    }
    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const currentPosition = positionRef.current;
      if (currentPosition) {
        const nextPosition = clampFloatingPosition(
          currentPosition.left,
          currentPosition.top,
        );
        positionRef.current = nextPosition;
        setPosition(nextPosition);
        try {
          window.localStorage.setItem(
            WHATSAPP_POSITION_KEY,
            JSON.stringify(nextPosition),
          );
        } catch (error) {
          console.error("Could not save WhatsApp button position.", error);
        }
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handlePointerDown = (
    event: React.PointerEvent<HTMLAnchorElement>,
  ) => {
    if (event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const initialPosition = clampFloatingPosition(rect.left, rect.top);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      initialLeft: initialPosition.left,
      initialTop: initialPosition.top,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (
    event: React.PointerEvent<HTMLAnchorElement>,
  ) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (Math.hypot(deltaX, deltaY) > 5) drag.moved = true;
    if (!drag.moved) return;
    setIsDragging(true);
    const nextPosition = clampFloatingPosition(
      drag.initialLeft + deltaX,
      drag.initialTop + deltaY,
    );
    positionRef.current = nextPosition;
    setPosition(nextPosition);
  };

  const handlePointerEnd = (
    event: React.PointerEvent<HTMLAnchorElement>,
  ) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.moved) {
      const nextPosition = clampFloatingPosition(
        drag.initialLeft + event.clientX - drag.startX,
        drag.initialTop + event.clientY - drag.startY,
      );
      persistPosition(nextPosition);
      draggedRef.current = true;
      window.setTimeout(() => {
        draggedRef.current = false;
      }, 0);
    }
    dragRef.current = null;
    setIsDragging(false);
  };

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (draggedRef.current) {
      event.preventDefault();
      draggedRef.current = false;
      return;
    }

    const pageHeading = document
      .querySelector("main h1")
      ?.textContent?.replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
    const pageTitle = pageHeading || document.title.trim().slice(0, 120) || pathname;
    const isCartPage = pathname === "/cart" || pathname === "/account/cart";
    const cartPageUrl = isCartPage
      ? buildSharedCartUrl(window.location.origin, cartItems)
      : `${window.location.origin}${window.location.pathname}`;

    event.currentTarget.href = buildWhatsAppSupportUrl({
      pathname,
      pageTitle,
      pageUrl: cartPageUrl,
      cartCount,
      cartItems: isCartPage
        ? cartItems.map((item) => ({
            title: item.listing?.title,
            quantity: item.quantity,
            selectedAttributes: item.selected_attributes,
          }))
        : undefined,
    });
  };

  return (
    <div
      className="ayokah-wa-widget"
      style={
        position
          ? {
              left: position.left,
              top: position.top,
              right: "auto",
              bottom: "auto",
            }
          : undefined
      }
    >
      <a
        href={defaultHref}
        draggable={false}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onClick={handleClick}
        aria-label="Chat with Àyòkáh support on WhatsApp"
        title="Chat with support"
        className={`ayokah-wa-fab${isDragging ? " is-dragging" : ""}${
          isCheckoutPage && isCheckoutNudging ? " is-checkout-nudging" : ""
        }`}
      >
        <MessagesSquare size={24} strokeWidth={2.2} aria-hidden="true" />
      </a>
      {isCheckoutPage && (
        <CheckoutSupportPrompt onNudge={handleCheckoutNudge} />
      )}
    </div>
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
  const [showStartupPreview, setShowStartupPreview] = useState(false);
  const pathname = usePathname();
  const isStandalonePage = MARKETPLACE_SHELL_EXCLUDED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const frame = window.requestAnimationFrame(() =>
      setShowStartupPreview(true),
    );
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!showStartupPreview) return;

    let active = true;
    let removeTimer: number | undefined;

    void (async () => {
      const logo = document.getElementById(
        "ayokah-startup-preview-logo",
      );
      if (logo instanceof HTMLImageElement) {
        try {
          await logo.decode();
        } catch (error) {
          console.error("Could not load the startup logo.", error);
        }
      }

      try {
        await SplashScreen.hide();
      } catch (error) {
        console.error("Could not hide the native launch screen.", error);
      }

      if (active) {
        removeTimer = window.setTimeout(
          () => setShowStartupPreview(false),
          1200,
        );
      }
    })();

    return () => {
      active = false;
      if (removeTimer !== undefined) window.clearTimeout(removeTimer);
    };
  }, [showStartupPreview]);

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
      <MarketplaceCommerceProvider>
        {showStartupPreview && (
          <div
            className="ayokah-startup-preview"
            role="status"
            aria-label="Opening Àyòkáh"
          >
            <Image
              id="ayokah-startup-preview-logo"
              src="/logo.png"
              alt="Àyòkáh"
              width={1343}
              height={292}
              priority
              unoptimized
              className="ayokah-startup-preview__logo"
            />
          </div>
        )}
        <MarketplaceLayout
          isStandalonePage={isStandalonePage}
          pathname={pathname}
          fallbackCartCount={cartCount}
          fallbackWishlistCount={wishlistCount}
        >
          {children}
        </MarketplaceLayout>
      </MarketplaceCommerceProvider>
    </QueryClientProvider>
  );
}
