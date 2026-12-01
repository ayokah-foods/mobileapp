"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createAvatar } from "@dicebear/core";
import * as lorelei from "@dicebear/lorelei";
import {
  Heart,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  MapPin,
  MessageCircle,
  PackageArrowBendUpLeft,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { useMarketplaceCommerce } from "@/hooks/useMarketplaceCommerce";
import { useSignOut } from "@/hooks/useSignOut";
import { serviceChatEnabled } from "@/services/serviceChat";

interface AccountNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const navigation: AccountNavItem[] = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/orders", label: "Orders", icon: ShoppingBag },
  { href: "/account/track", label: "Track order", icon: Truck },
  { href: "/account/cart", label: "Cart", icon: ShoppingCart },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  ...(serviceChatEnabled
    ? [{ href: "/account/chat", label: "Chat", icon: MessageCircle }]
    : []),
  { href: "/account/returns", label: "Returns", icon: PackageArrowBendUpLeft },
  { href: "/account/profile", label: "Profile settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return href === "/account"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "A"
  );
}

export function CustomerAccountShell({
  children,
}: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname() || "/account";
  const { currentUser } = useMarketplaceCommerce();
  const { signOut, signingOut } = useSignOut();
  const activeTab = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    activeTab.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  const name =
    currentUser?.name?.trim() || currentUser?.email || "Your account";
  const currentUserId = currentUser?.id;
  const avatarSrc = useMemo(
    () =>
      currentUserId !== undefined
        ? createAvatar(lorelei, { seed: String(currentUserId) }).toDataUri()
        : null,
    [currentUserId],
  );
  const accountNavigation: AccountNavItem[] =
    currentUser?.role === "customer"
      ? [
          ...navigation,
          {
            href: "/onboarding/seller",
            label: "Become a Seller",
            icon: Store,
          },
        ]
      : navigation;

  return (
    <div
      className={`mx-auto w-full px-3 py-4 sm:px-6 sm:py-8 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8 ${
        pathname.startsWith("/account/chat") ? "max-w-screen-2xl" : "max-w-6xl"
      }`}
    >
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="mb-3 hidden items-center gap-3 rounded-3xl border border-border bg-background p-4 lg:flex">
          {avatarSrc ? (
            <Image
              src={avatarSrc}
              alt=""
              width={44}
              height={44}
              unoptimized
              className="size-11 shrink-0 rounded-2xl bg-primary"
            />
          ) : (
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary font-heading text-sm font-bold text-primary-foreground">
              {getInitials(name)}
            </span>
          )}
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-foreground">
              {name}
            </span>
            <span className="block truncate text-xs text-muted">
              {currentUser?.email ?? "Customer"}
            </span>
          </span>
        </div>

        <nav
          aria-label="Customer account"
          className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:rounded-3xl lg:border lg:border-border lg:bg-background lg:p-2 [&::-webkit-scrollbar]:hidden"
        >
          {accountNavigation.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                ref={active ? activeTab : undefined}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors touch-manipulation lg:rounded-2xl lg:border-0 lg:px-3 ${
                  active
                    ? "border-primary bg-primary text-primary-foreground lg:bg-primary/10 lg:text-primary"
                    : "border-border bg-background text-muted hover:text-foreground lg:bg-transparent lg:hover:bg-surface"
                }`}
              >
                <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">{label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={signingOut}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-medium text-tertiary transition-colors hover:bg-tertiary/10 disabled:opacity-60 lg:rounded-2xl lg:border-0 lg:px-3"
          >
            {signingOut ? (
              <LoaderCircle
                className="size-[18px] animate-spin"
                aria-hidden="true"
              />
            ) : (
              <LogOut className="size-[18px]" aria-hidden="true" />
            )}
            <span className="whitespace-nowrap">Log out</span>
          </button>
        </nav>
      </aside>

      <div className="min-w-0 pt-2 lg:pt-0">{children}</div>
    </div>
  );
}
