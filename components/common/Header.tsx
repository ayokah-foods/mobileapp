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
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { Logo } from "./Logo";
import { SearchInput } from "./SearchInput";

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
  cartCount?: number;
  wishlistCount?: number;
  onSearch?: (query: string) => void;
  onNavigateCategory?: (category: HeaderCategory) => void;
}

export function Header({
  categories,
  isAuthenticated = false,
  userName,
  cartCount = 0,
  wishlistCount = 0,
  onSearch,
  onNavigateCategory,
}: HeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const searchInputRef = useRef<HTMLInputElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Touch gesture coordinates
  const headerTouchStartY = useRef<number | null>(null);
  const drawerTouchStartX = useRef<number | null>(null);

  // Strictly display the 10 latest categories
  const latestTenCategories = categories.slice(0, 10);

  // Auto-focus search input when expanded
  useEffect(() => {
    if (searchOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [searchOpen]);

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
    onSearch?.(val.trim());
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
                      placeholder="Search African groceries, foods & fashion..."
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
                      <div className="px-4 py-2.5 border-b border-border">
                        <p className="text-xs text-muted">Signed in as</p>
                        <p className="text-sm font-heading font-semibold text-foreground truncate">
                          {userName}
                        </p>
                      </div>
                    )}

                    <Link
                      href="/track-order"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="min-h-[46px] px-4 flex items-center gap-3 text-sm font-medium text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
                    >
                      <PackageSearch size={18} className="text-primary shrink-0" />
                      <span className="flex-1 truncate">Track Order</span>
                    </Link>

                    <Link
                      href="/cart"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="min-h-[46px] px-4 flex items-center gap-3 text-sm font-medium text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
                    >
                      <ShoppingCart size={18} className="text-primary shrink-0" />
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
                      className="min-h-[46px] px-4 flex items-center gap-3 text-sm font-medium text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
                    >
                      <Heart size={18} className="text-primary shrink-0" />
                      <span className="flex-1 truncate">Wishlists</span>
                      {wishlistCount > 0 && (
                        <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-secondary text-secondary-foreground">
                          {wishlistCount}
                        </span>
                      )}
                    </Link>

                    {/* Login: rendered ONLY when user is unauthenticated */}
                    {!isAuthenticated && (
                      <div className="pt-1.5 mt-1.5 border-t border-border px-2">
                        <Link
                          href="/login"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="min-h-[46px] px-3 rounded-xl bg-primary text-primary-foreground flex items-center gap-3 text-sm font-semibold active:opacity-90 transition-opacity touch-manipulation"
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
                placeholder="Search groceries, foods, fashion..."
              />
            </div>
          )}

          {/* Desktop Horizontal Quick-Category Strip (10 Latest Categories) */}
          {latestTenCategories.length > 0 && (
            <nav
              aria-label="Latest categories"
              className="hidden md:flex items-center gap-2 py-2 border-t border-border overflow-x-auto no-scrollbar"
            >
              {latestTenCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  onClick={() => onNavigateCategory?.(cat)}
                  className="shrink-0 max-w-[160px] h-9 px-3 rounded-full border border-border bg-surface hover:border-primary text-foreground flex items-center gap-2 text-xs font-medium transition-colors"
                >
                  <span className="text-primary shrink-0 flex items-center">
                    {cat.icon ?? <Sparkles size={14} />}
                  </span>
                  <span className="truncate">{cat.name}</span>
                </Link>
              ))}
            </nav>
          )}
        </div>
      </header>

      {/* Slide-Over Hamburger Drawer: 10 Latest Categories */}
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
            <div className="px-4 pb-3 border-b border-border flex items-center justify-between gap-2">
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
                Latest Categories
              </span>
              <span className="text-xs text-muted">
                Top {latestTenCategories.length}
              </span>
            </div>

            {/* 10 Latest Categories List (Icon + Single-Line Truncated Name) */}
            <nav
              aria-label="Mobile category list"
              className="flex-1 overflow-y-auto px-3 py-1 space-y-1"
            >
              {latestTenCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  onClick={() => {
                    onNavigateCategory?.(cat);
                    setDrawerOpen(false);
                  }}
                  className="min-h-[48px] px-3 rounded-xl flex items-center gap-3 text-foreground active:bg-surface hover:bg-surface transition-colors touch-manipulation"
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

            {/* Drawer Footer Link */}
            <div className="px-4 pt-3 border-t border-border">
              <Link
                href="/categories"
                onClick={() => setDrawerOpen(false)}
                className="min-h-[46px] w-full rounded-xl bg-secondary text-secondary-foreground text-sm font-medium flex items-center justify-center gap-2 active:opacity-90 touch-manipulation"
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
