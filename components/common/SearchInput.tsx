"use client";

import React, { forwardRef, useEffect, useState } from "react";
import Image from "next/image";
import { PackageSearch, Search, X } from "lucide-react";
import Link from "next/link";
import {
  LISTING_SUGGESTION_MIN_QUERY_LENGTH,
  type ListingSuggestion,
} from "@/services/listings";
import { cloudinaryThumbnail } from "@/lib/imageUrl";

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  onSubmitSearch?: (value: string) => void;
  recentSearches?: string[];
  popularSearches?: string[];
  onSelectRecentSearch?: (value: string) => void;
  rightSlot?: React.ReactNode;
  containerClassName?: string;
  suggestions?: ListingSuggestion[];
  suggestionsLoading?: boolean;
  onSelectSuggestion?: (suggestion: ListingSuggestion) => void;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onChange,
      onClear,
      onSubmitSearch,
      recentSearches = [],
      popularSearches = [],
      onSelectRecentSearch,
      rightSlot,
      placeholder = "Search groceries, food, fashion...",
      className = "",
      containerClassName = "",
      suggestions = [],
      suggestionsLoading = false,
      onSelectSuggestion,
      ...props
    },
    ref
  ) => {
    const [focused, setFocused] = useState(false);
    const [termIndex, setTermIndex] = useState(0);
    const rotating = value === "" && !focused && popularSearches.length > 1;
    const suggestedTerm =
      popularSearches.length > 0
        ? popularSearches[termIndex % popularSearches.length]
        : null;

    useEffect(() => {
      if (!rotating) return;
      const timer = window.setInterval(
        () => setTermIndex((current) => current + 1),
        3500,
      );
      return () => window.clearInterval(timer);
    }, [rotating]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && onSubmitSearch) {
        e.preventDefault();
        onSubmitSearch(
          value.trim() === "" && suggestedTerm ? suggestedTerm : value,
        );
      }
      props.onKeyDown?.(e);
    };

    return (
      <div className={`relative w-full flex items-center ${containerClassName}`}>
        <Search
          size={18}
          className="pointer-events-none absolute left-3.5 text-muted"
          aria-hidden="true"
        />

        <input
          ref={ref}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          {...props}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          placeholder={
            suggestedTerm ? `Search "${suggestedTerm}"` : placeholder
          }
          className={[
            "w-full min-h-12 rounded-full bg-surface text-foreground placeholder:text-muted",
            "text-[16px] leading-normal pl-10 border border-border outline-none",
            "focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20",
            "transition-colors touch-manipulation",
            "[&::-webkit-search-cancel-button]:hidden",
            rightSlot ? "pr-20" : "pr-11",
            className,
          ].join(" ")}
        />

        <div className="absolute right-2 flex items-center gap-1">
          {value.length > 0 && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                onChange("");
                onClear?.();
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center text-muted active:bg-border/60 touch-manipulation"
            >
              <X size={16} />
            </button>
          )}
          {rightSlot}
        </div>

        {focused &&
          value.trim().length >= LISTING_SUGGESTION_MIN_QUERY_LENGTH &&
          (suggestionsLoading || suggestions.length > 0) && (
            <div
              onMouseDown={(e) => e.preventDefault()}
              className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 overflow-hidden rounded-2xl border border-border bg-background p-2 shadow-xl"
              aria-live="polite"
            >
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted">
                Products
              </p>
              {suggestionsLoading ? (
                <p className="px-3 py-3 text-sm text-muted">Searching...</p>
              ) : (
                <ul aria-label="Product suggestions">
                  {suggestions.map((suggestion) => (
                    <li key={suggestion.id}>
                      <Link
                        href={`/item/${encodeURIComponent(suggestion.slug)}`}
                        onClick={() => {
                          setFocused(false);
                          onSelectSuggestion?.(suggestion);
                        }}
                        className="flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-border bg-surface text-muted">
                          {suggestion.image_url ? (
                            <Image
                              src={
                                cloudinaryThumbnail(suggestion.image_url, 96) ??
                                suggestion.image_url
                              }
                              alt=""
                              fill
                              sizes="48px"
                              unoptimized
                              className="object-cover"
                            />
                          ) : (
                            <span className="flex size-full items-center justify-center">
                              <PackageSearch size={19} aria-hidden="true" />
                            </span>
                          )}
                        </span>
                        <span className="line-clamp-2">{suggestion.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

        {focused &&
          value.trim() === "" &&
          (recentSearches.length > 0 || popularSearches.length > 0) &&
          onSelectRecentSearch && (
            <div
              onMouseDown={(e) => e.preventDefault()}
              className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 rounded-2xl border border-border bg-background p-2 shadow-xl">
              {recentSearches.length > 0 && (
                <>
                  <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted">
                    Recent searches
                  </p>
                  <ul aria-label="Recent searches">
                    {recentSearches.map((query) => (
                      <li key={query}>
                        <button
                          type="button"
                          onClick={() => onSelectRecentSearch(query)}
                          className="min-h-11 w-full rounded-xl px-3 text-left text-sm text-foreground transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          {query}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {popularSearches.length > 0 && (
                <>
                  <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted">
                    Popular searches
                  </p>
                  <ul
                    aria-label="Popular searches"
                    className="flex flex-wrap gap-2 px-3 pb-2"
                  >
                    {popularSearches.map((query) => (
                      <li key={query}>
                        <button
                          type="button"
                          onClick={() => onSelectRecentSearch(query)}
                          className="min-h-9 rounded-full border border-border bg-surface px-3 text-sm text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          {query}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
      </div>
    );
  }
);

SearchInput.displayName = "SearchInput";
