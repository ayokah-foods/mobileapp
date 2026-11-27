"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  LayoutGrid,
  ShoppingCart,
  Heart,
  User,
  MessageCircle,
} from "lucide-react";
import {
  buildWhatsAppSupportUrl,
  type ActiveProductContext,
} from "@/lib/whatsappSupport";

export interface MobileFooterNavProps {
  cartCount?: number;
  wishlistCount?: number;
  activeProduct?: ActiveProductContext | null;
  customerName?: string | null;
  pageTitle?: string | null;
}

interface NavTabItem {
  key: string;
  label: string;
  href: string;
  matchPrefixes: string[];
  badge?: number;
  Icon: React.ComponentType<{
    size?: number;
    strokeWidth?: number;
    className?: string;
  }>;
}

export function MobileFooterNav({
  cartCount = 0,
  wishlistCount = 0,
  activeProduct = null,
  customerName = null,
  pageTitle = null,
}: MobileFooterNavProps) {
  const pathname = usePathname() || "/";

  const navItems: NavTabItem[] = [
    {
      key: "home",
      label: "Home",
      href: "/",
      matchPrefixes: ["/"],
      Icon: Home,
    },
    {
      key: "categories",
      label: "Categories",
      href: "/categories",
      matchPrefixes: ["/categories", "/category"],
      Icon: LayoutGrid,
    },
    {
      key: "cart",
      label: "Cart",
      href: "/cart",
      matchPrefixes: ["/cart"],
      badge: cartCount,
      Icon: ShoppingCart,
    },
    {
      key: "wishlist",
      label: "Wishlist",
      href: "/wishlist",
      matchPrefixes: ["/wishlist"],
      badge: wishlistCount,
      Icon: Heart,
    },
    {
      key: "account",
      label: "Account",
      href: "/account",
      matchPrefixes: ["/account", "/login", "/track-order"],
      Icon: User,
    },
  ];

  const isTabActive = (item: NavTabItem) => {
    if (item.href === "/") {
      return pathname === "/";
    }
    return item.matchPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  };

  const whatsappHref = buildWhatsAppSupportUrl({
    pathname,
    pageTitle,
    product: activeProduct,
    customerName,
    cartCount,
  });

  return (
    <>
      {/* Floating WhatsApp Chat Action on Right Above Footer */}
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Àyòkáh customer care on WhatsApp"
        className="ayokah-wa-fab md:hidden fixed right-4 z-40 w-14 h-14 rounded-full border border-border shadow-lg flex items-center justify-center active:scale-95 transition-transform touch-manipulation"
      >
        <MessageCircle size={24} strokeWidth={2.2} aria-hidden="true" />
        {activeProduct?.title && (
          <span
            aria-hidden="true"
            className="ayokah-wa-fab-badge absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full ring-2 ring-background"
          />
        )}
      </a>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile primary navigation"
        className="ayokah-bottom-nav md:hidden fixed bottom-0 inset-x-0 z-40"
      >
        <div className="h-16 px-1 grid grid-cols-5 items-center">
          {navItems.map((item) => {
            const active = isTabActive(item);
            const { Icon } = item;

            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl mx-0.5 select-none transition-colors touch-manipulation",
                  active
                    ? "text-primary font-semibold"
                    : "text-muted hover:text-foreground",
                ].join(" ")}
              >
                <span className="relative flex items-center justify-center">
                  <Icon
                    size={20}
                    strokeWidth={active ? 2.4 : 1.9}
                    aria-hidden="true"
                  />
                  {typeof item.badge === "number" && item.badge > 0 && (
                    <span className="ayokah-wa-fab-badge absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full text-[10px] font-bold leading-none flex items-center justify-center">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                </span>
                <span className="text-[11px] leading-none truncate max-w-full">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
