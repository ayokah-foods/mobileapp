"use client";

import React, { forwardRef, useId } from "react";
import { ChevronDown } from "lucide-react";

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectDropdownProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
}

export const SelectDropdown = forwardRef<HTMLSelectElement, SelectDropdownProps>(
  (
    {
      label,
      options,
      placeholder,
      error,
      helperText,
      className = "",
      containerClassName = "",
      id,
      disabled,
      value,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;

    return (
      <div className={`w-full flex flex-col gap-1.5 ${containerClassName}`}>
        {label && (
          <label
            htmlFor={selectId}
            className="text-sm font-medium text-foreground select-none"
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          <select
            ref={ref}
            id={selectId}
            value={value}
            disabled={disabled}
            aria-invalid={!!error}
            className={[
              "w-full min-h-[48px] appearance-none rounded-xl bg-background",
              "text-[16px] leading-normal pl-3.5 pr-10 border outline-none",
              "transition-colors touch-manipulation",
              value === "" || value === undefined
                ? "text-muted"
                : "text-foreground",
              error
                ? "border-tertiary focus:ring-2 focus:ring-tertiary/25"
                : "border-border focus:border-primary focus:ring-2 focus:ring-primary/20",
              disabled ? "opacity-50 cursor-not-allowed bg-surface" : "",
              className,
            ].join(" ")}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className="text-foreground bg-background"
              >
                {opt.label}
              </option>
            ))}
          </select>

          <ChevronDown
            size={18}
            className="pointer-events-none absolute right-3.5 text-muted"
            aria-hidden="true"
          />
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

SelectDropdown.displayName = "SelectDropdown";
