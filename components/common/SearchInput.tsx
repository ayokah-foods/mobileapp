"use client";

import React, { forwardRef } from "react";
import { Search, X } from "lucide-react";

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  onSubmitSearch?: (value: string) => void;
  recentSearches?: string[];
  onSelectRecentSearch?: (value: string) => void;
  rightSlot?: React.ReactNode;
  containerClassName?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onChange,
      onClear,
      onSubmitSearch,
      recentSearches = [],
      onSelectRecentSearch,
      rightSlot,
      placeholder = "Search groceries, food, fashion...",
      className = "",
      containerClassName = "",
      ...props
    },
    ref
  ) => {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && onSubmitSearch) {
        e.preventDefault();
        onSubmitSearch(value);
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
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={[
            "w-full min-h-12 rounded-full bg-surface text-foreground placeholder:text-muted",
            "text-[16px] leading-normal pl-10 border border-border outline-none",
            "focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20",
            "transition-colors touch-manipulation",
            "[&::-webkit-search-cancel-button]:hidden",
            rightSlot ? "pr-20" : "pr-11",
            className,
          ].join(" ")}
          {...props}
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

        {value.trim() === "" &&
          recentSearches.length > 0 &&
          onSelectRecentSearch && (
            <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 rounded-2xl border border-border bg-background p-2 shadow-xl">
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
            </div>
          )}
      </div>
    );
  }
);

SearchInput.displayName = "SearchInput";
