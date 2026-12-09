"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  CircleDollarSign,
  BarChart3,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Package,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShoppingBag,
  Share2,
  Settings,
  Sparkles,
  Truck,
  Undo2,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import { Logo } from "@/components/common/Logo";
import {
  fetchAdminMyPermissions,
  type AdminModuleKey,
} from "@/services/adminPlatform";
import { logout } from "@/services/auth";
import { clearAuthSession, getAuthSession } from "@/services/authSession";

interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  module: AdminModuleKey;
  badge?: string;
  children?: { label: string; href: string }[];
}

const adminNavigation: AdminNavItem[] = [
  {
    label: "Overview",
    href: "/admin",
    icon: LayoutDashboard,
    module: "dashboard",
  },
  {
    label: "Orders",
    href: "/admin/orders",
    icon: ShoppingBag,
    module: "orders",
  },
  {
    label: "Products & services",
    href: "/admin/items",
    icon: Package,
    module: "catalog",
    children: [
      { label: "Products", href: "/admin/items" },
      { label: "Services", href: "/admin/services" },
      { label: "Categories", href: "/admin/catalog/categories" },
      { label: "Item options", href: "/admin/catalog/attributes" },
    ],
  },
  {
    label: "Shipments",
    href: "/admin/shipments",
    icon: Truck,
    module: "shipments",
  },
  {
    label: "Returns",
    href: "/admin/returns",
    icon: Undo2,
    module: "shipments",
  },
  {
    label: "Delivery areas",
    href: "/admin/delivery-zones",
    icon: MapPin,
    module: "shipments",
  },
  {
    label: "Bookings & services",
    href: "/admin/service/bookings",
    icon: LifeBuoy,
    module: "service",
    children: [
      { label: "Bookings", href: "/admin/service/bookings" },
      { label: "Price requests", href: "/admin/service/quotes" },
      { label: "Messages", href: "/admin/service/conversations" },
      { label: "Follow-ups", href: "/admin/service/recovery" },
    ],
  },
  {
    label: "Promotions & updates",
    href: "/admin/growth/promotions",
    icon: Sparkles,
    module: "growth",
    children: [
      { label: "Promotions", href: "/admin/growth/promotions" },
      { label: "Discount use", href: "/admin/growth/redemptions" },
      { label: "Reviews", href: "/admin/growth/reviews" },
      {
        label: "Announcements",
        href: "/admin/growth/announcement-banners",
      },
      { label: "Home page banners", href: "/admin/growth/hero-banners" },
      { label: "Sign-in banners", href: "/admin/growth/auth-promo-slides" },
    ],
  },
  {
    label: "Payments & payouts",
    href: "/admin/finance/payment-transactions",
    icon: CircleDollarSign,
    module: "finance",
    children: [
      { label: "Payments", href: "/admin/finance/payment-transactions" },
      { label: "Balances", href: "/admin/finance/wallets" },
      { label: "Balance history", href: "/admin/finance/wallet-transactions" },
      { label: "Service fees", href: "/admin/finance/commissions" },
      { label: "Payouts", href: "/admin/finance/payout-requests" },
    ],
  },
  {
    label: "Customers & sellers",
    href: "/admin/people",
    icon: Users,
    module: "people",
    children: [
      { label: "Customers", href: "/admin/people/customers" },
      { label: "Sellers & shops", href: "/admin/people/shops" },
      { label: "Seller information", href: "/admin/people/seller-profiles" },
      { label: "Identity checks", href: "/admin/people/kyc" },
      { label: "Bank accounts", href: "/admin/people/payout-accounts" },
    ],
  },
  {
    label: "Sales channels",
    href: "/admin/channels/meta",
    icon: Share2,
    module: "integrations",
    children: [
      { label: "Meta", href: "/admin/channels/meta" },
      { label: "Microsoft Shopping", href: "/admin/channels/microsoft" },
      { label: "Pinterest", href: "/admin/channels/pinterest" },
      { label: "Google Shopping", href: "/admin/channels/google" },
    ],
  },
  {
    label: "Reports",
    href: "/admin/analytics/search-demand",
    icon: BarChart3,
    module: "search_demand",
    children: [
      { label: "Popular searches", href: "/admin/analytics/search-demand" },
      { label: "Website visitors", href: "/admin/analytics/visitors" },
      { label: "Saved items", href: "/admin/analytics/wishlists" },
      { label: "Shopping carts", href: "/admin/analytics/carts" },
    ],
  },
  {
    label: "Business settings",
    href: "/admin/platform/countries",
    icon: Settings,
    module: "platform",
    children: [
      { label: "Countries", href: "/admin/platform/countries" },
      {
        label: "Delivery companies",
        href: "/admin/platform/shipping-providers",
      },
      { label: "Notifications", href: "/admin/platform/notifications" },
      { label: "Staff access", href: "/admin/platform/staff" },
      { label: "Staff activity", href: "/admin/platform/activity" },
    ],
  },
];

function routeMatches(pathname: string, href: string) {
  if (href.includes("#")) return pathname === href.split("#")[0];
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "A"
  );
}

export default function AdminDashboardClientLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname() || "/admin";
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [admin, setAdmin] = useState<{
    name: string;
    email: string;
    role: string;
  } | null>(null);
  const [moduleAccess, setModuleAccess] = useState<
    Partial<Record<AdminModuleKey, { can_view: boolean; can_manage: boolean }>>
  >({});
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [session, access] = await Promise.all([
          getAuthSession(),
          fetchAdminMyPermissions(),
        ]);
        if (!active) return;
        if (session?.user) {
          setAdmin({
            name: session.user.name,
            email: session.user.email,
            role: access.role,
          });
        }
        setModuleAccess(
          Object.fromEntries(
            access.permissions.map((permission) => [
              permission.module,
              {
                can_view: permission.can_view,
                can_manage: permission.can_manage,
              },
            ]),
          ),
        );
      } catch (error: unknown) {
        console.error("Could not load admin module permissions.", error);
        toast.error("Could not load your admin access.");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const visibleNavigation = adminNavigation
    .filter(
      (item) =>
        admin?.role === "admin" ||
        moduleAccess[item.module]?.can_view ||
        moduleAccess[item.module]?.can_manage,
    )
    .map((item) =>
      item.module === "platform" && admin?.role !== "admin"
        ? {
            ...item,
            children: item.children?.filter(
              (child) =>
                child.href !== "/admin/platform/staff" &&
                child.href !== "/admin/platform/activity",
            ),
          }
        : item,
    );
  const activeTitle =
    visibleNavigation
      .flatMap((item) => [item, ...(item.children ?? [])])
      .sort((a, b) => b.href.length - a.href.length)
      .find((item) => routeMatches(pathname, item.href))?.label ?? "Overview";
  const adminName = admin?.name.trim() || admin?.email || "Administrator";

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      console.error("Could not clear the server session.", error);
    }
    try {
      await clearAuthSession();
      toast.success("You’re signed out.");
    } catch (error) {
      console.error("Could not clear local admin session.", error);
      toast.error("Could not fully clear your sign-in data.");
    } finally {
      setLoggingOut(false);
      router.replace("/login");
    }
  }

  return (
    <div className="admin-dashboard-layout">
      {mobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close admin navigation"
          className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-[2px] md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}
      <aside
        aria-label="Admin navigation"
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(84vw,18rem)] flex-col border-r border-border bg-background transition-[transform,width] duration-200 md:sticky md:top-0 md:z-20 md:translate-x-0 ${
          sidebarCollapsed ? "md:w-20" : "md:w-64"
        } ${mobileSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        <div
          className={`flex h-16 shrink-0 items-center border-b border-border px-4 ${
            sidebarCollapsed ? "md:justify-center md:px-0" : ""
          }`}
        >
          <div className={sidebarCollapsed ? "md:hidden" : ""}>
            <Logo size="sm" href="/admin" />
          </div>
          {sidebarCollapsed && (
            <Link
              href="/admin"
              aria-label="Àyòkáh administration"
              className="hidden size-10 items-center justify-center rounded-xl md:flex"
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
            aria-label="Close admin navigation"
            className="ml-auto inline-flex size-10 items-center justify-center rounded-xl text-muted hover:bg-surface md:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {visibleNavigation.map((item) => {
            const Icon = item.icon;
            const childActive = item.children?.some((child) =>
              routeMatches(pathname, child.href),
            );
            const active = item.children
              ? Boolean(childActive)
              : routeMatches(pathname, item.href);
            const rowClass = `group relative flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
              sidebarCollapsed ? "md:justify-center md:px-0" : ""
            } ${
              active
                ? "bg-primary/10 text-primary"
                : "text-muted hover:bg-surface hover:text-foreground"
            }`;
            if (item.children) {
              const open = !sidebarCollapsed && (expanded[item.label] ?? childActive);
              return (
                <div key={item.label}>
                  {sidebarCollapsed ? (
                    <Link
                      href={item.children[0].href}
                      title={item.label}
                      className={rowClass}
                      onClick={() => setMobileSidebarOpen(false)}
                    >
                      <Icon className="size-5 shrink-0" aria-hidden="true" />
                      <span className="md:hidden">{item.label}</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      aria-expanded={open}
                      className={rowClass}
                      onClick={() =>
                        setExpanded((current) => ({
                          ...current,
                          [item.label]: !open,
                        }))
                      }
                    >
                      <Icon className="size-5 shrink-0" aria-hidden="true" />
                      <span className="flex-1 text-left">{item.label}</span>
                      <ChevronDown
                        className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                  {open ? (
                    <div className="ml-5 mt-1 space-y-1 border-l border-border pl-3">
                      {item.children.map((child) => {
                        const childIsActive = routeMatches(pathname, child.href);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            aria-current={childIsActive ? "page" : undefined}
                            onClick={() => setMobileSidebarOpen(false)}
                            className={`flex min-h-10 items-center rounded-lg px-3 text-sm transition-colors ${
                              childIsActive
                                ? "bg-primary/10 font-semibold text-primary"
                                : "text-muted hover:bg-surface hover:text-foreground"
                            }`}
                          >
                            {child.label}
                          </Link>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            }
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={sidebarCollapsed ? item.label : undefined}
                onClick={() => setMobileSidebarOpen(false)}
                className={rowClass}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className={sidebarCollapsed ? "md:hidden" : ""}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <div
            className={`flex items-center gap-3 ${
              sidebarCollapsed ? "md:flex-col" : ""
            }`}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
              {initials(adminName)}
            </span>
            <div className={`min-w-0 flex-1 ${sidebarCollapsed ? "md:hidden" : ""}`}>
              <p className="truncate text-sm font-semibold">{adminName}</p>
              <p className="truncate text-xs text-muted">
                {admin?.email ?? "Administrator"}
              </p>
            </div>
            <button
              type="button"
              disabled={loggingOut}
              aria-label="Sign out"
              onClick={handleLogout}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface hover:text-tertiary disabled:opacity-50"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            aria-label="Open admin navigation"
            onClick={() => setMobileSidebarOpen(true)}
            className="inline-flex size-10 items-center justify-center rounded-xl text-muted hover:bg-surface md:hidden"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
            className="hidden size-10 items-center justify-center rounded-xl text-muted hover:bg-surface md:inline-flex"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="size-5" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="size-5" aria-hidden="true" />
            )}
          </button>
          <h1 className="truncate font-heading text-lg font-bold">
            {activeTitle}
          </h1>
          <span className="ml-auto navigation-new-badge">Admin</span>
        </header>
        <main className="min-h-[calc(100dvh-4rem)]">{children}</main>
      </div>
    </div>
  );
}
