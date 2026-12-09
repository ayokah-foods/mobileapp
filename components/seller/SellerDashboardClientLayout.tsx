"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import axios from "axios";
import {
  BadgeCheck,
  BanknoteArrowUp,
  ChartNoAxesCombined,
  ChevronDown,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquareText,
  PackageArrowBendUpLeft,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Settings,
  ShoppingBasket,
  Store,
  Truck,
  User,
  X,
  KazakhTenge,
  type LucideIcon,
  BadgePercent,
  Share2,
} from "lucide-react";
import toast from "react-hot-toast";
import { Logo } from "@/components/common/Logo";
import { NotificationPrompt } from "@/components/common/NotificationPrompt";
import { useEngagementPromptState } from "@/hooks/useEngagementPromptState";
import { logout } from "@/services/auth";
import { clearAuthSession, getAuthSession } from "@/services/authSession";
import { getMySellerShop } from "@/services/sellerOnboarding";
import { serviceChatEnabled } from "@/services/serviceChat";
import { PUSH_TOKEN_KEY, resumeChatAccountBindings, suspendChatAccountBindings, withChatDeviceLock } from "@/services/serviceChatNotifications";

export interface SellerSubMenuItem {
  label: string;
  href: string;
  icon?: LucideIcon;
  badge?: string;
}

export interface SellerNavItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  children?: SellerSubMenuItem[];
}

const sellerNavigation: SellerNavItem[] = [
  {
    key: "overview",
    label: "Overview",
    href: "/seller",
    icon: LayoutDashboard,
  },

  {
    key: "items",
    label: "Items",
    href: "/seller/items",
    icon: ListChecks,
    children: [
      { label: "All Items", href: "/seller/items", icon: ListChecks },
      {
        label: "Stock Management",
        href: "/seller/items/stocks",
        icon: ListChecks,
      },
      {
        label: "Item Variations",
        href: "/seller/items/variants",
        icon: ListChecks,
      },
      { label: "Add New Item", href: "/seller/items/new", icon: PlusCircle },
    ],
  },
  {
    key: "orders",
    label: "Orders",
    href: "/seller/orders",
    icon: ShoppingBasket,
    children: [
      { label: "All Orders", href: "/seller/orders", icon: ShoppingBasket },
      {
        label: "Returns",
        href: "/seller/orders/returns",
        icon: PackageArrowBendUpLeft,
      },
    ],
  },

  {
    key: "reviews",
    label: "Reviews",
    href: "/seller/reviews",
    icon: MessageSquareText,
  },
  {
    key: "promotions",
    label: "Promotions",
    href: "/seller/promotions",
    icon: BadgePercent,
    children: [
      { label: "Campaigns", href: "/seller/promotions", icon: BadgePercent },
      {
        label: "Redemptions",
        href: "/seller/promotions/redeemed",
        icon: BadgeCheck,
      },
      {
        label: "Add new campaign",
        href: "/seller/promotions/new",
        icon: PlusCircle,
      },
    ],
  },
  {
    key: "transactions",
    label: "Transactions",
    href: "/seller/transactions",
    icon: KazakhTenge,
    children: [
      { label: "Overview", href: "/seller/transactions", icon: KazakhTenge },
      { label: "Item sales", href: "/seller/transactions/sales", icon: ShoppingBasket },
      { label: "Commissions", href: "/seller/transactions/commissions", icon: KazakhTenge },
      { label: "Delivery fees", href: "/seller/transactions/delivery", icon: Truck },
      { label: "Discounted items", href: "/seller/transactions/discounts", icon: BadgePercent },
      { label: "Payout activity", href: "/seller/transactions/payouts", icon: BanknoteArrowUp },
    ],
  },
  {
    key: "report-card",
    label: "Report Card",
    href: "/seller/report-card",
    icon: ChartNoAxesCombined,
  },
  {
    key: "integrations",
    label: "Integrations",
    href: "/seller/channels/meta",
    icon: Share2,
    children: [
      {
        label: "Meta",
        href: "/seller/channels/meta",
        icon: Share2,
      },
      {
        label: "Microsoft Shopping",
        href: "/seller/channels/meta#microsoft",
        icon: Share2,
        badge: "Coming soon",
      },
      {
        label: "Pinterest Catalog",
        href: "/seller/channels/meta#pinterest",
        icon: Share2,
        badge: "Coming soon",
      },
      {
        label: "Google Shopping",
        href: "/seller/channels/google",
        icon: Share2,
      },
    ],
  },
   {
    key: "shipping-service",
    label: "Shipping service",
    href: "/seller/shipping-service",
    icon: Truck,
    children: [
      {
        label: "New Shipment",
        href: "/seller/shipping-service/",
        icon: KazakhTenge,
        badge: "New",
      },
      {
        label: "Top up",
        href: "/seller/shipping-service/top-up",
        icon: KazakhTenge,
        badge: "New",
      },
      {
        label: "Shipment history",
        href: "/seller/shipping-service/history",
        icon: PackageArrowBendUpLeft,
        badge: "New",
      },
    ],
  },
  {
    key: "settings",
    label: "Shop & Profile",
    href: "/seller/setup",
    icon: Settings,
    children: [
      { label: "Shop Setup", href: "/seller/setup", icon: Store },
      { label: "Fulfilment settings", href: "/seller/fulfilment", icon: Truck },
      { label: "Profile Setup", href: "/seller/profile", icon: User },
      {
        label: "Identity & Payout",
        href: "/seller/identity-verification",
        icon: BanknoteArrowUp,
      },
    ],
  },
];

// Hrefs that only make sense for shops that ship physical products.
const productOnlyHrefs = new Set([
  "/seller/items/stocks",
  "/seller/items/variants",
  "/seller/orders/returns",
  "/seller/transactions/delivery",
  "/seller/fulfilment",
]);

function navigationForServiceShop(items: SellerNavItem[]): SellerNavItem[] {
  const serviceLabels: Record<string, string> = {
    "All Items": "All Services",
    "Add New Item": "Add New Service",
  };
  const filtered = items.map((item) => {
    const children = item.children
      ?.filter((c) => !productOnlyHrefs.has(c.href))
      .map((c) => ({ ...c, label: serviceLabels[c.label] ?? c.label }));
    const labelled =
      item.key === "items" ? { ...item, label: "Services" } : item;
    if (!children) return labelled;
    // A submenu with a single entry is just a link.
    return { ...labelled, children: children.length > 1 ? children : undefined };
  });
  if (!serviceChatEnabled) return filtered;
  return [
    ...filtered.slice(0, 3),
    { key: "chat", label: "Chats", href: "/seller/chat", icon: MessageSquareText },
    ...filtered.slice(3),
  ];
}

const supportEmail = "support@ayokah.co.uk";

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "S"
  );
}

function isRouteMatch(pathname: string, href: string): boolean {
  if (href === "/seller") return pathname === "/seller";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function isNavItemActive(pathname: string, item: SellerNavItem): boolean {
  if (item.children?.length) {
    return item.children.some((child) => isRouteMatch(pathname, child.href));
  }
  return isRouteMatch(pathname, item.href);
}

export default function SellerDashboardClientLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname() || "/seller";
  const router = useRouter();
  const promptState = useEngagementPromptState(pathname);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const [seller, setSeller] = useState<{
    name: string;
    email: string;
    slug: string | null;
    shopType: string | null;
  } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    getAuthSession()
      .then(async (session) => {
        if (!active || session?.user?.role !== "seller") return;

        setSeller({
          name: session.user.name,
          email: session.user.email,
          slug: null,
          shopType: null,
        });
        try {
          const shop = await getMySellerShop();
          if (active) {
            setSeller((current) =>
              current ? { ...current, slug: shop.slug, shopType: shop.shop_type } : current,
            );
          }
        } catch (error) {
          if (!axios.isAxiosError(error) || error.response?.status !== 404) {
            throw error;
          }
        }
      })
      .catch((error: unknown) => {
        console.error("Could not load the seller account details.", error);
        toast.error("Could not load your seller account details.");
      });

    return () => {
      active = false;
    };
  }, []);

  const sellerName = seller?.name.trim() || seller?.email || "Seller account";
  const sellerEmail =
    seller?.email && seller.email !== sellerName
      ? seller.email
      : "Signed in seller";
  const isServiceShop = seller?.shopType?.toLowerCase() === "service";
  const navigation = isServiceShop
    ? navigationForServiceShop(sellerNavigation)
    : sellerNavigation;
  const activeParentKey = navigation.find(
    (item) => item.children?.length && isNavItemActive(pathname, item),
  )?.key;

  const toggleSubmenu = (key: string, currentlyExpanded: boolean) => {
    setOpenMenus((prev) => ({ ...prev, [key]: !currentlyExpanded }));
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    suspendChatAccountBindings();
    let serverLogoutFailed = false;
    let deviceClearFailed = false;
    try {
      await withChatDeviceLock(async ({ unbindAccount }) => {
        const token = window.localStorage.getItem(PUSH_TOKEN_KEY);
        if (token) await unbindAccount(token);
        try {
          await logout();
        } catch (error) {
          if (serviceChatEnabled) throw error;
          serverLogoutFailed = true;
          console.error("Could not clear the server authentication cookies.", error);
        }
        try {
          await clearAuthSession();
        } catch (error) {
          console.error("Could not clear the seller session from this device.", error);
          deviceClearFailed = true;
        }
      });
    } catch (error) {
      resumeChatAccountBindings();
      console.error("Could not complete sign-out.", error);
      toast.error("Could not complete sign-out. Check your connection and try again.");
      setLoggingOut(false);
      return;
    }
    if (deviceClearFailed) {
      toast.error("Could not fully clear sign-in data from this device.");
    } else if (serverLogoutFailed) {
      toast.error(
        "Signed out on this device, but the server could not confirm logout.",
      );
    } else {
      toast.success("You’re signed out.");
    }
    router.replace("/login");
  };

  // Resolve header title from child match first, then parent match
  const activePageTitle = (() => {
    for (const item of navigation) {
      if (item.children?.length) {
        const matchedChild = [...item.children]
          .sort((a, b) => b.href.length - a.href.length)
          .find((child) => isRouteMatch(pathname, child.href));
        if (matchedChild) return matchedChild.label;
      }
      if (isRouteMatch(pathname, item.href)) {
        return item.label;
      }
    }
    return sellerNavigation[0].label;
  })();

  return (
    <div className="flex min-h-dvh bg-surface">
      {mobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close seller navigation"
          className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-[2px] md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <aside
        id="seller-dashboard-sidebar"
        aria-label="Seller navigation"
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(84vw,18rem)] flex-col border-r border-border bg-background transition-[transform,width] duration-200 md:sticky md:top-0 md:z-20 md:translate-x-0 ${
          sidebarCollapsed ? "md:w-20" : "md:w-64"
        } ${mobileSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        {/* Brand Header */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-border px-4 ${
            sidebarCollapsed ? "md:justify-center md:px-0" : ""
          }`}
        >
          <div className={sidebarCollapsed ? "md:hidden" : ""}>
            <Logo size="sm" href="/seller" />
          </div>
          {sidebarCollapsed && (
            <Link
              href="/seller"
              aria-label="Àyòkáh seller dashboard"
              className="hidden size-10 items-center justify-center rounded-xl md:flex"
              onClick={() => setMobileSidebarOpen(false)}
            >
              <Image
                src="/apple-touch-icon.png"
                alt=""
                width={40}
                height={40}
                className="size-10"
              />
            </Link>
          )}
          <button
            type="button"
            aria-label="Close seller navigation"
            className="ml-auto inline-flex size-10 items-center justify-center rounded-xl text-muted hover:bg-surface hover:text-foreground md:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Links & Submenus */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navigation.map((item) => {
            const { key, label, href, icon: Icon, children: subItems } = item;
            const hasChildren = Boolean(subItems && subItems.length > 0);
            const isActive = isNavItemActive(pathname, item);
            const isExpanded = Object.hasOwn(openMenus, key)
              ? openMenus[key]
              : activeParentKey === key;

            if (!hasChildren) {
              return (
                <Link
                  key={key}
                  href={href}
                  aria-label={label}
                  aria-current={isActive ? "page" : undefined}
                  title={sidebarCollapsed ? label : undefined}
                  onClick={() => setMobileSidebarOpen(false)}
                  className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors touch-manipulation ${
                    sidebarCollapsed ? "md:justify-center md:px-0" : ""
                  } ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted hover:bg-surface hover:text-foreground"
                  }`}
                >
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  <span className={sidebarCollapsed ? "md:hidden" : ""}>
                    {label}
                  </span>
                  {sidebarCollapsed && (
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-secondary px-3 py-2 text-xs font-medium text-secondary-foreground shadow-lg md:group-hover:block md:group-focus-visible:block"
                    >
                      {label}
                    </span>
                  )}
                </Link>
              );
            }

            return (
              <div key={key} className="group/menu relative">
                {/* Parent Accordion Button */}
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={`seller-submenu-${key}`}
                  aria-label={label}
                  onClick={() => {
                    if (sidebarCollapsed) {
                      setSidebarCollapsed(false);
                      setOpenMenus((prev) => ({ ...prev, [key]: true }));
                    } else {
                      toggleSubmenu(key, isExpanded);
                    }
                  }}
                  className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors touch-manipulation ${
                    sidebarCollapsed ? "md:justify-center md:px-0" : ""
                  } ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted hover:bg-surface hover:text-foreground"
                  }`}
                >
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  <span
                    className={`flex-1 truncate text-left ${
                      sidebarCollapsed ? "md:hidden" : ""
                    }`}
                  >
                    {label}
                  </span>
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={`shrink-0 transition-transform duration-200 ${
                      isExpanded ? "rotate-180" : ""
                    } ${sidebarCollapsed ? "md:hidden" : ""}`}
                  />
                </button>

                {/* Expanded Sidebar Submenu List */}
                {isExpanded && (
                  <div
                    id={`seller-submenu-${key}`}
                    className={`mt-1 space-y-1 border-l border-border pl-3 ml-5 ${
                      sidebarCollapsed ? "md:hidden" : ""
                    }`}
                  >
                    {subItems!.map((sub) => {
                      // Avoid highlighting parent "/seller/items" when on "/seller/items/new"
                      const hasMoreSpecificSibling = subItems!.some(
                        (other) =>
                          other.href !== sub.href &&
                          other.href.startsWith(`${sub.href}/`) &&
                          isRouteMatch(pathname, other.href),
                      );
                      const isSubActive =
                        !hasMoreSpecificSibling &&
                        isRouteMatch(pathname, sub.href);
                      const SubIcon = sub.icon;

                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          aria-current={isSubActive ? "page" : undefined}
                          onClick={() => setMobileSidebarOpen(false)}
                          className={`flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors touch-manipulation ${
                            isSubActive
                              ? "bg-primary/10 text-primary font-semibold"
                              : "text-muted hover:bg-surface hover:text-foreground"
                          }`}
                        >
                          {SubIcon && (
                            <SubIcon
                              className="size-4 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="min-w-0 flex-1 truncate">{sub.label}</span>
                          {sub.badge && (
                            <span className="navigation-new-badge">
                              {sub.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}

                {/* Collapsed Desktop Sidebar Hover/Focus Flyout Submenu */}
                {sidebarCollapsed && (
                  <div className="pointer-events-none absolute left-full top-0 z-50 ml-3 hidden min-w-48 rounded-xl border border-border bg-background p-1.5 shadow-lg md:group-hover/menu:pointer-events-auto md:group-hover/menu:block md:group-focus-within/menu:pointer-events-auto md:group-focus-within/menu:block">
                    <p className="px-3 py-1.5 text-xs font-heading font-bold uppercase tracking-wider text-muted">
                      {label}
                    </p>
                    <div className="space-y-0.5">
                      {subItems!.map((sub) => {
                        const hasMoreSpecificSibling = subItems!.some(
                          (other) =>
                            other.href !== sub.href &&
                            other.href.startsWith(`${sub.href}/`) &&
                            isRouteMatch(pathname, other.href),
                        );
                        const isSubActive =
                          !hasMoreSpecificSibling &&
                          isRouteMatch(pathname, sub.href);
                        const SubIcon = sub.icon;

                        return (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            aria-current={isSubActive ? "page" : undefined}
                            className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors ${
                              isSubActive
                                ? "bg-primary/10 text-primary font-semibold"
                                : "text-foreground hover:bg-surface"
                            }`}
                          >
                            {SubIcon && (
                              <SubIcon
                                className="size-4 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate">{sub.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Seller Profile & Sign Out Footer */}
        <div className="border-t border-border p-3">
          <div
            className={`flex min-w-0 items-center gap-3 ${
              sidebarCollapsed ? "md:flex-col md:gap-2" : ""
            }`}
          >
            <div
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary"
            >
              {getInitials(sellerName)}
            </div>
            <div
              className={`min-w-0 flex-1 ${sidebarCollapsed ? "md:hidden" : ""}`}
            >
              <p className="truncate text-sm font-semibold text-foreground">
                {sellerName}
              </p>
              <p className="truncate text-xs text-muted">{sellerEmail}</p>
            </div>
            <button
              type="button"
              aria-label={loggingOut ? "Signing out" : "Sign out"}
              title={sidebarCollapsed ? "Sign out" : undefined}
              disabled={loggingOut}
              onClick={handleLogout}
              className="group relative inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
            >
              <LogOut className="size-5 shrink-0" aria-hidden="true" />
              <span className={sidebarCollapsed ? "md:hidden" : ""}>
                {loggingOut ? "Signing out…" : "Sign out"}
              </span>
              {sidebarCollapsed && (
                <span
                  role="tooltip"
                  className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-secondary px-3 py-2 text-xs font-medium text-secondary-foreground shadow-lg md:group-hover:block md:group-focus-visible:block"
                >
                  Sign out
                </span>
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      {serviceChatEnabled && promptState.privacyChosen && (
        <NotificationPrompt
          autoPromptReady={promptState.notificationReady}
        />
      )}
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <header className="ayokah-header sticky z-30 w-full">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              aria-label="Open seller navigation"
              aria-controls="seller-dashboard-sidebar"
              aria-expanded={mobileSidebarOpen}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:bg-surface md:hidden"
              onClick={() => setMobileSidebarOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label={
                sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
              }
              aria-controls="seller-dashboard-sidebar"
              aria-expanded={!sidebarCollapsed}
              className="hidden size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:bg-surface md:inline-flex"
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen size={19} aria-hidden="true" />
              ) : (
                <PanelLeftClose size={19} aria-hidden="true" />
              )}
            </button>

            <h1 className="min-w-0 flex-1 truncate font-heading text-lg font-bold text-foreground sm:text-xl">
              {activePageTitle}
            </h1>
            {seller?.slug && (
              <a
                rel="noopener noreferrer"
                href={`https://ayokah.co.uk/shop/${encodeURIComponent(seller.slug)}`}
                className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <ShoppingBasket size={17} aria-hidden="true" />
                <span className="hidden sm:inline">Preview Store</span>
              </a>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-border bg-background px-4 py-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] text-xs text-muted sm:px-6">
          <div className="mx-auto flex w-full max-w-screen-2xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>Àyòkáh Seller Centre</p>
            <p>
              Need a hand?{" "}
              <a
                href={`mailto:${supportEmail}?subject=Seller%20support`}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Contact seller support
              </a>
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
