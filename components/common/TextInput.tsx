"use client";

import React, { forwardRef, useId } from "react";

export interface TextInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightElement,
      className = "",
      containerClassName = "",
      id,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <div className={`w-full flex flex-col gap-1.5 ${containerClassName}`}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-foreground select-none"
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3.5 text-muted flex items-center">
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={!!error}
            className={[
              "w-full min-h-[48px] rounded-xl bg-background text-foreground placeholder:text-muted",
              "text-[16px] leading-normal transition-colors touch-manipulation",
              "border outline-none",
              error
                ? "border-tertiary focus:ring-2 focus:ring-tertiary/25"
                : "border-border focus:border-primary focus:ring-2 focus:ring-primary/20",
              leftIcon ? "pl-10" : "pl-3.5",
              rightElement ? "pr-11" : "pr-3.5",
              disabled ? "opacity-50 cursor-not-allowed bg-surface" : "",
              className,
            ].join(" ")}
            {...props}
          />

          {rightElement && (
            <div className="absolute right-2.5 flex items-center">
              {rightElement}
            </div>
          )}
        </div>

        {error ? (
          <p role="alert" className="text-xs font-medium text-tertiary">
            {error}
          </p>
        ) : helperText ? (
          <p className="text-xs text-muted">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

TextInput.displayName = "TextInput";
