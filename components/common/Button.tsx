"use client";

import React, { forwardRef } from "react";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "tertiary" | "outline" | "ghost";
  fullWidth?: boolean;
  loading?: boolean;
}

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "bg-primary text-primary-foreground active:opacity-90",
  secondary: "bg-secondary text-secondary-foreground active:opacity-90",
  tertiary: "bg-tertiary text-tertiary-foreground active:opacity-90",
  outline:
    "border border-border bg-background text-foreground active:bg-surface",
  ghost: "bg-transparent text-foreground active:bg-surface",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      fullWidth = false,
      loading = false,
      disabled,
      className = "",
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={[
          "min-h-[48px] px-5 rounded-xl font-medium text-[15px]",
          "inline-flex items-center justify-center gap-2 select-none",
          "transition-all active:scale-[0.99] touch-manipulation",
          "disabled:opacity-50 disabled:pointer-events-none",
          variantClasses[variant],
          fullWidth ? "w-full" : "",
          className,
        ].join(" ")}
        {...props}
      >
        {loading && (
          <span
            aria-hidden="true"
            className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
          />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
