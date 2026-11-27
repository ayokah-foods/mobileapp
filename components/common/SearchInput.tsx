"use client";

import React, { forwardRef } from "react";
import { Search, X } from "lucide-react";

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  onSubmitSearch?: (value: string) => void;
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
            "w-full min-h-[48px] rounded-full bg-surface text-foreground placeholder:text-muted",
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
      </div>
    );
  }
);

SearchInput.displayName = "SearchInput";
