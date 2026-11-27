"use client";

import React, { forwardRef, useId } from "react";
import { Check } from "lucide-react";

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: React.ReactNode;
  description?: string;
  error?: string;
  containerClassName?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      label,
      description,
      error,
      className = "",
      containerClassName = "",
      id,
      disabled,
      checked,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const checkboxId = id ?? generatedId;

    return (
      <div className={`flex flex-col gap-1 ${containerClassName}`}>
        <label
          htmlFor={checkboxId}
          className={[
            "inline-flex items-start gap-3 min-h-[44px] py-1.5 select-none touch-manipulation",
            disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
          ].join(" ")}
        >
          <span className="relative flex items-center justify-center mt-0.5 shrink-0">
            <input
              ref={ref}
              id={checkboxId}
              type="checkbox"
              checked={checked}
              disabled={disabled}
              className="peer sr-only"
              {...props}
            />
            <span
              className={[
                "w-5 h-5 rounded-md border flex items-center justify-center transition-colors",
                error
                  ? "border-tertiary"
                  : "border-border peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30",
                "peer-checked:bg-primary peer-checked:border-primary bg-background",
                className,
              ].join(" ")}
            >
              <Check
                size={14}
                strokeWidth={3}
                className="text-primary-foreground opacity-0 peer-checked:opacity-100 transition-opacity"
              />
            </span>
            {/* Fallback check icon controlled by peer-checked via wrapper */}
            <Check
              size={14}
              strokeWidth={3}
              className="pointer-events-none absolute text-primary-foreground opacity-0 peer-checked:opacity-100 transition-opacity"
            />
          </span>

          <span className="flex flex-col">
            <span className="text-sm font-medium text-foreground leading-snug">
              {label}
            </span>
            {description && (
              <span className="text-xs text-muted mt-0.5 leading-normal">
                {description}
              </span>
            )}
          </span>
        </label>

        {error && (
          <p role="alert" className="text-xs font-medium text-tertiary pl-8">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Checkbox.displayName = "Checkbox";
