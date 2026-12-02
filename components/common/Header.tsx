"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Menu,
  X,
  Search,
  User,
  PackageSearch,
  ShoppingCart,
  Heart,
  LogIn,
  LogOut,
  Store,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  MessageCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { Logo } from "./Logo";
import { SearchInput } from "./SearchInput";
import { serviceChatEnabled } from "@/services/serviceChat";
import {
  addSearchHistoryEntry,
  loadSearchHistory,
  saveSearchHistory,
} from "@/services/searchHistory";
import {
  fetchListingSuggestions,
  type ListingSuggestion,
} from "@/services/listings";

export interface HeaderCategory {
  id: string | number;
  name: string;
  slug: string;
  icon?: React.ReactNode;
}

export interface HeaderProps {
  categories: HeaderCategory[];
  isAuthenticated?: boolean;
  userName?: string;
  userRole?: string;
  cartCount?: number;
  wishlistCount?: number;
  onLogout?: () => Promise<void>;
  onSearch?: (query: string) => void;
  onNavigateCategory?: (category: HeaderCategory) => void;
}

export function Header({
  categories,
  isAuthenticated = false,
  userName,
  userRole,
  cartCount = 0,
  wishlistCount = 0,
  onLogout,
  onSearch,
  onNavigateCategory,
}: HeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<ListingSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [categoryScrollState, setCategoryScrollState] = useState({
    canScrollLeft: false,
    canScrollRight: false,
  });

  const searchInputRef = useRef<HTMLInputElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const categoryRailRef = useRef<HTMLDivElement>(null);
  const searchHistoryRevision = useRef(0);

  // Touch gesture coordinates
  const headerTouchStartY = useRef<number | null>(null);
  const drawerTouchStartX = useRef<number | null>(null);

  // Keep the quick-access row and drawer focused on 10 categories.
  const quickCategories = categories.slice(0, 10);

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSuggestionsLoading(true);
      fetchListingSuggestions(query, controller.signal)
        .then((items) => {
          if (!controller.signal.aborted) setSuggestions(items);
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            console.error("Could not load search suggestions.", error);
            setSuggestions([]);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setSuggestionsLoading(false);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  useEffect(() => {
    const rail = categoryRailRef.current;
    if (!rail) return;

    const updateScrollState = () => {
      const canScrollLeft = rail.scrollLeft > 1;
      const canScrollRight =
        rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 1;

      setCategoryScrollState((current) =>
        current.canScrollLeft === canScrollLeft &&
        current.canScrollRight === canScrollRight
          ? current
          : { canScrollLeft, canScrollRight },
      );
    };

    updateScrollState();
    rail.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);

    return () => {
      rail.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [quickCategories.length]);

  // Auto-focus search input when expanded
  useEffect(() => {
    if (searchOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [searchOpen]);

  useEffect(() => {
    let active = true;
    const revision = searchHistoryRevision.current;

    void loadSearchHistory()
      .then((history) => {
        if (active && searchHistoryRevision.current === revision) {
          setRecentSearches(history);
        }
      })
      .catch((error: unknown) => {
        console.error("Could not load recent searches from this device.", error);
      });

    return () => {
      active = false;
    };
  }, []);

  // Close account dropdown & search on outside tap/click
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountOpen(false);
      }
      if (
        searchOpen &&
        searchQuery.trim() === "" &&
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [searchOpen, searchQuery]);

  // Lock body scroll when mobile category drawer is open
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  // Hand gesture on header: swipe down opens search, swipe up collapses it
  const handleHeaderTouchStart = (e: React.TouchEvent) => {
    headerTouchStartY.current = e.touches[0].clientY;
  };

  const handleHeaderTouchEnd = (e: React.TouchEvent) => {
    if (headerTouchStartY.current === null) return;
    const deltaY = e.changedTouches[0].clientY - headerTouchStartY.current;
    if (deltaY > 36) {
      setSearchOpen(true);
      setAccountOpen(false);
    } else if (deltaY < -36 && searchQuery.trim() === "") {
      setSearchOpen(false);
    }
    headerTouchStartY.current = null;
  };

  // Hand gesture on category drawer: swipe left closes drawer
  const handleDrawerTouchStart = (e: React.TouchEvent) => {
    drawerTouchStartX.current = e.touches[0].clientX;
  };

  const handleDrawerTouchEnd = (e: React.TouchEvent) => {
    if (drawerTouchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - drawerTouchStartX.current;
    if (deltaX < -48) {
      setDrawerOpen(false);
    }
    drawerTouchStartX.current = null;
  };

  const handleSearchSubmit = (val: string) => {
    const query = val.trim();
    if (!query) return;

    searchHistoryRevision.current += 1;
    const nextHistory = addSearchHistoryEntry(recentSearches, query);
    setRecentSearches(nextHistory);
    setSearchQuery(query);
    void saveSearchHistory(nextHistory).catch((error: unknown) => {
      console.error("Could not save recent searches on this device.", error);
      toast.error("Recent searches could not be saved on this device.");
    });
    onSearch?.(query);
  };

  const handleLogout = async () => {
    if (!onLogout || logoutPending) return;

    setLogoutPending(true);
    try {
      await onLogout();
      setAccountOpen(false);
    } catch {
      toast.error("We couldn’t clear your session. Please try again.");
    } finally {
      setLogoutPending(false);
    }
  };

  const scrollCategories = (direction: -1 | 1) => {
    const rail = categoryRailRef.current;
    if (!rail) return;

    rail.scrollBy({
      left: direction * Math.max(240, rail.clientWidth * 0.65),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };

  return (
    <>
      <header
        className="ayokah-header sticky top-0 z-40 w-full select-none"
        onTouchStart={handleHeaderTouchStart}
        onTouchEnd={handleHeaderTouchEnd}
      >
        {/* African woven geometric accent ribbon */}
        <div className="ayokah-kente-strip" aria-hidden="true" />

        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          {/* Primary Top Row */}
          <div className="h-16 flex items-center justify-between gap-2">
            {/* Left: Hamburger + Desktop Logo */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                aria-label="Open categories menu"
                aria-expanded={drawerOpen}
                onClick={() => {
                  setDrawerOpen(true);
                  setAccountOpen(false);
                }}
                className="w-11 h-11 rounded-xl border border-border bg-surface text-foreground flex items-center justify-center active:scale-95 transition-transform touch-manipulation"
              >
                <Menu size={22} />
              </button>

              {/* Desktop Brand Logo */}
              <div className="hidden md:block">
                <Logo size="md" showTagline />
              </div>
            </div>

            {/* Center: Mobile Brand Logo */}
            <div className="md:hidden flex-1 flex justify-center min-w-0">
              <Logo size="sm" />
            </div>

            {/* Right: Expandable Search Trigger + Account Dropdown */}
            <div
              ref={searchContainerRef}
              className="flex items-center justify-end gap-1.5 sm:gap-2.5 md:flex-1 md:max-w-xl"
            >
              {/* Desktop Inline Expandable Search (Hover, Click, or Gesture) */}
              <div
                onMouseEnter={() => setSearchOpen(true)}
                onMouseLeave={() => {
                  if (
                    document.activeElement !== searchInputRef.current &&
                    searchQuery.trim() === ""
                  ) {
                    setSearchOpen(false);
                  }
                }}
                className="hidden md:flex items-center justify-end w-full"
              >
                {searchOpen ? (
                  <div className="w-full flex items-center gap-2 transition-all">
                    <SearchInput
                      ref={searchInputRef}
                      value={searchQuery}
                      onChange={setSearchQuery}
                      onSubmitSearch={handleSearchSubmit}
                      recentSearches={recentSearches}
                      onSelectRecentSearch={handleSearchSubmit}
                      placeholder="Search African groceries, foods & fashion..."
                      suggestions={suggestions}
                      suggestionsLoading={suggestionsLoading}
                      onSelectSuggestion={() => {
                        setSearchQuery("");
                        setSearchOpen(false);
                      }}
                    />
                    <button
                      type="button"
                      aria-label="Close search"
                      onClick={() => {
                        setSearchQuery("");
                        setSearchOpen(false);
                      }}
                      className="w-11 h-11 shrink-0 rounded-xl border border-border bg-surface text-foreground flex items-center justify-center touch-manipulation"
                    >
                      <X size={18} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label="Search products"
                    onClick={() => setSearchOpen(true)}
                    className="w-11 h-11 rounded-xl border border-border bg-surface text-foreground hover:border-primary flex items-center justify-center transition-colors touch-manipulation"
                  >
                    <Search size={20} />
                  </button>
                )}
              </div>

              {/* Mobile Search Toggle Icon */}
              <button
                type="button"
                aria-label={searchOpen ? "Close search" : "Open search"}
                aria-expanded={searchOpen}
                onClick={() => {
                  setSearchOpen((prev) => !prev);
                  setAccountOpen(false);
                }}
                className="md:hidden w-11 h-11 rounded-xl border border-border bg-surface text-foreground flex items-center justify-center active:scale-95 transition-transform touch-manipulation"
              >
                {searchOpen ? <X size={20} /> : <Search size={20} />}
              </button>

              <Link
                href="/wishlist"
                aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ""}`}
                className="relative hidden md:flex w-11 h-11 items-center justify-center rounded-xl border border-border bg-surface text-foreground transition-colors hover:border-primary"
              >
                <Heart size={20} aria-hidden="true" />
                {wishlistCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex min-w-4 h-4 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-bold leading-none text-secondary-foreground">
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                href="/cart"
                aria-label={`Cart${cartCount ? `, ${cartCount} items` : ""}`}
                className="relative hidden md:flex w-11 h-11 items-center justify-center rounded-xl border border-border bg-surface text-foreground transition-colors hover:border-primary"
              >
                <ShoppingCart size={20} aria-hidden="true" />
                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex min-w-4 h-4 items-center justify-center rounded-full bg-tertiary px-1 text-[10px] font-bold leading-none text-tertiary-foreground">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>

              {/* Account Icon + Dropdown Menu */}
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  aria-label="Account menu"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  className="relative w-11 h-11 rounded-xl border border-border bg-surface text-foreground hover:border-primary flex items-center justify-center active:scale-95 transition-all touch-manipulation"
                >
                  <User size={20} />
                  {cartCount + wishlistCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-tertiary ring-2 ring-background"
                    />
                  )}
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-2xl border border-border bg-background shadow-lg py-2 z-50"
                  >
                    {isAuthenticated && userName && (
                      <div className="px-4 py-2.5 ">
                        <p className="text-xs text-muted">Signed in as</p>
                        <p className="text-sm font-heading font-semibold text-foreground truncate">
                          {userName}
                        </p>
                      </div>
                    )}

                    <Link
                      href="/account"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="min-h-11.5 px-4 flex items-center gap-3 text-sm font-medium text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
                    >
                      <User size={18} className="text-primary shrink-0" />
                      <span className="flex-1 truncate">Your account</span>
                    </Link>

                    {serviceChatEnabled && (
                      <Link
                        href={isAuthenticated ? "/account/chat" : "/chat"}
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="min-h-11.5 px-4 flex items-center gap-3 text-sm font-medium text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
                      >
                        <MessageCircle size={18} className="text-primary shrink-0" />
                        <span className="flex-1 truncate">Chats</span>
                      </Link>
                    )}

                    <Link
                      href="/account/track"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="min-h-11.5 px-4 flex items-center gap-3 text-sm font-medium text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
                    >
                      <PackageSearch
                        size={18}
                        className="text-primary shrink-0"
                      />
                      <span className="flex-1 truncate">Track Order</span>
                    </Link>

                    <Link
                      href="/cart"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="min-h-11.5 px-4 flex items-center gap-3 text-sm font-medium text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
                    >
                      <ShoppingCart
                        size={18}
                        className="text-primary shrink-0"
                      />
                      <span className="flex-1 truncate">Carts</span>
                      {cartCount > 0 && (
                        <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-tertiary text-tertiary-foreground">
                          {cartCount}
                        </span>
                      )}
                    </Link>

                    <Link
                      href="/wishlist"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="min-h-11.5 px-4 flex items-center gap-3 text-sm font-medium text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
                    >
                      <Heart size={18} className="text-primary shrink-0" />
                      <span className="flex-1 truncate">Wishlists</span>
                      {wishlistCount > 0 && (
                        <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-secondary text-secondary-foreground">
                          {wishlistCount}
                        </span>
                      )}
                    </Link>

                    {isAuthenticated && (
                      <div className="mt-1.5 border-t border-border pt-1.5">
                        {userRole === "seller" && (
                          <Link
                            href="/seller"
                            role="menuitem"
                            onClick={() => setAccountOpen(false)}
                            className="min-h-11.5 px-4 flex items-center gap-3 text-sm font-medium text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
                          >
                            <Store
                              size={18}
                              className="text-primary shrink-0"
                            />
                            <span className="flex-1 truncate">
                              Seller Portal
                            </span>
                          </Link>
                        )}
                        {userRole === "customer" && (
                          <Link
                            href="/onboarding/seller"
                            role="menuitem"
                            onClick={() => setAccountOpen(false)}
                            className="min-h-11.5 px-4 flex items-center gap-3 text-sm font-medium text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
                          >
                            <Store
                              size={18}
                              className="text-primary shrink-0"
                            />
                            <span className="flex-1 truncate">
                              Become a Seller
                            </span>
                          </Link>
                        )}
                        {onLogout && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => void handleLogout()}
                            disabled={logoutPending}
                            aria-busy={logoutPending}
                            className="min-h-11.5 w-full px-4 flex items-center gap-3 text-sm font-medium text-foreground active:bg-surface hover:bg-surface disabled:cursor-wait disabled:opacity-60 transition-colors touch-manipulation"
                          >
                            <LogOut
                              size={18}
                              className="text-primary shrink-0"
                            />
                            <span className="flex-1 truncate text-left">
                              {logoutPending ? "Signing out…" : "Log out"}
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Login: rendered ONLY when user is unauthenticated */}
                    {!isAuthenticated && (
                      <div className="pt-1.5 mt-1.5  px-2">
                        <Link
                          href="/login"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="min-h-11.5 px-3 rounded-xl bg-primary text-primary-foreground flex items-center gap-3 text-sm font-semibold active:opacity-90 transition-opacity touch-manipulation"
                        >
                          <LogIn size={18} className="shrink-0" />
                          <span className="flex-1 truncate">Login</span>
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Expanded Search Bar (Tap, Swipe-Down Gesture) */}
          {searchOpen && (
            <div className="md:hidden pb-3 pt-1">
              <SearchInput
                ref={searchInputRef}
                value={searchQuery}
                onChange={setSearchQuery}
                onSubmitSearch={handleSearchSubmit}
                recentSearches={recentSearches}
                onSelectRecentSearch={handleSearchSubmit}
                placeholder="Search groceries, foods, fashion..."
                suggestions={suggestions}
                suggestionsLoading={suggestionsLoading}
                onSelectSuggestion={() => {
                  setSearchQuery("");
                  setSearchOpen(false);
                }}
              />
            </div>
          )}

          {/* Desktop Horizontal Category Browser */}
          {quickCategories.length > 0 && (
            <nav
              aria-label="Shop categories"
              className="hidden border-t border-border bg-linear-to-r from-surface via-background to-surface md:block"
            >
              <div className="mx-auto flex max-w-7xl items-center gap-3 px-3 py-2 sm:px-6">
                <div className="hidden shrink-0 items-center gap-2 border-r border-primary/15 pr-3 lg:flex">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-primary to-tertiary text-primary-foreground shadow-sm">
                    <Sparkles size={17} />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Discover
                    </span>
                    <span className="block text-xs font-bold text-foreground">
                      Categories
                    </span>
                  </span>
                </div>

                <div className="relative min-w-0 flex-1">
                  {categoryScrollState.canScrollLeft && (
                    <button
                      type="button"
                      aria-label="Scroll categories left"
                      aria-controls="header-category-rail"
                      onClick={() => scrollCategories(-1)}
                      className="absolute left-0 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-md transition hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <ChevronLeft size={17} />
                    </button>
                  )}

                  <div
                    id="header-category-rail"
                    ref={categoryRailRef}
                    className="no-scrollbar flex items-center gap-2 overflow-x-auto scroll-smooth px-1 py-1"
                  >
                    {quickCategories.map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/category/${cat.slug}`}
                        onClick={() => onNavigateCategory?.(cat)}
                        className="group flex h-14.5 w-41 shrink-0 items-center gap-2 rounded-2xl border border-border/70 bg-background px-2.5 shadow-sm ring-1 ring-border/50 transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98]"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary/10 to-tertiary/10 text-primary transition-colors group-hover:from-primary group-hover:to-tertiary group-hover:text-primary-foreground">
                          {cat.icon ?? <Sparkles size={18} />}
                        </span>
                        <span className="line-clamp-2 min-w-0 flex-1 text-[11px] font-semibold leading-4 text-foreground transition-colors group-hover:text-primary">
                          {cat.name}
                        </span>
                        <ChevronRight
                          size={14}
                          className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        />
                      </Link>
                    ))}
                  </div>

                  {categoryScrollState.canScrollRight && (
                    <button
                      type="button"
                      aria-label="Scroll categories right"
                      aria-controls="header-category-rail"
                      onClick={() => scrollCategories(1)}
                      className="absolute right-0 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-md transition hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <ChevronRight size={17} />
                    </button>
                  )}
                </div>

                <Link
                  href="/categories"
                  className="flex shrink-0 items-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span>View all</span>
                  <ChevronRight size={15} />
                </Link>
              </div>
            </nav>
          )}
        </div>
      </header>

      {/* Slide-Over Hamburger Drawer: Quick Categories */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Browse categories"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-secondary/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />

          {/* Drawer Panel (Supports Swipe-Left Gesture to Close) */}
          <aside
            onTouchStart={handleDrawerTouchStart}
            onTouchEnd={handleDrawerTouchEnd}
            className="ayokah-drawer relative z-10 w-[84%] max-w-xs h-full border-r border-border flex flex-col shadow-xl"
          >
            {/* African woven accent at top of drawer */}
            <div
              className="ayokah-kente-strip absolute top-0 left-0 right-0"
              aria-hidden="true"
            />

            {/* Drawer Header */}
            <div className="px-4 pb-3  flex items-center justify-between gap-2">
              <Logo size="sm" href="/" />
              <button
                type="button"
                aria-label="Close categories menu"
                onClick={() => setDrawerOpen(false)}
                className="w-10 h-10 rounded-xl border border-border bg-surface text-foreground flex items-center justify-center active:scale-95 transition-transform touch-manipulation"
              >
                <X size={20} />
              </button>
            </div>

            {/* Section Label */}
            <div className="px-4 pt-4 pb-2 flex items-center justify-between">
              <span className="text-xs font-heading font-bold uppercase tracking-wider text-primary">
                Explore Categories
              </span>
            </div>

            {/* Quick category list (icon + single-line name) */}
            <nav
              aria-label="Mobile category list"
              className="flex-1 overflow-y-auto px-3 py-1 space-y-1"
            >
              {quickCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  onClick={() => {
                    onNavigateCategory?.(cat);
                    setDrawerOpen(false);
                  }}
                  className="min-h-12 px-3 rounded-xl flex items-center gap-3 text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
                >
                  <span className="w-9 h-9 rounded-lg bg-surface border border-border text-primary shrink-0 flex items-center justify-center">
                    {cat.icon ?? <Sparkles size={17} />}
                  </span>
                  <span className="flex-1 min-w-0 text-sm font-medium truncate">
                    {cat.name}
                  </span>
                  <ChevronRight size={16} className="text-muted shrink-0" />
                </Link>
              ))}
            </nav>

            {(!isAuthenticated ||
              userRole === "customer" ||
              userRole === "seller") && (
              <div className="px-4 pt-3 border-border">
                <Link
                  href={
                    !isAuthenticated
                      ? "/become-a-seller"
                      : userRole === "seller"
                        ? "/seller"
                        : "/onboarding/seller"
                  }
                  onClick={() => setDrawerOpen(false)}
                  className="min-h-11.5 w-full rounded-xl bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-2 active:opacity-90 touch-manipulation"
                >
                  <span>
                    {userRole === "seller"
                      ? "Seller Portal"
                      : "Become a Seller"}
                  </span>
                  <ChevronRight size={16} />
                </Link>
              </div>
            )}

            {/* Drawer Footer Link */}
            <div className="px-4 pt-3  border-border">
              <Link
                href="/categories"
                onClick={() => setDrawerOpen(false)}
                className="min-h-11.5 w-full rounded-xl bg-secondary text-secondary-foreground text-sm font-medium flex items-center justify-center gap-2 active:opacity-90 touch-manipulation"
              >
                <span>View All Categories</span>
                <ChevronRight size={16} />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
