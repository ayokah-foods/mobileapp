"use client";

import React, { forwardRef, useId } from "react";

export interface RadioProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: React.ReactNode;
  description?: string;
  containerClassName?: string;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(
  (
    {
      label,
      description,
      className = "",
      containerClassName = "",
      id,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const radioId = id ?? generatedId;

    return (
      <label
        htmlFor={radioId}
        className={[
          "inline-flex items-start gap-3 min-h-[44px] py-1.5 select-none touch-manipulation",
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
          containerClassName,
        ].join(" ")}
      >
        <span className="relative flex items-center justify-center mt-0.5 shrink-0">
          <input
            ref={ref}
            id={radioId}
            type="radio"
            disabled={disabled}
            className="peer sr-only"
            {...props}
          />
          <span
            className={[
              "w-5 h-5 rounded-full border border-border bg-background transition-colors",
              "peer-checked:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30",
              className,
            ].join(" ")}
          />
          <span className="pointer-events-none absolute w-2.5 h-2.5 rounded-full bg-primary scale-0 peer-checked:scale-100 transition-transform" />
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
    );
  }
);

Radio.displayName = "Radio";

export interface RadioGroupOption {
  value: string;
  label: React.ReactNode;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  name: string;
  label?: string;
  options: RadioGroupOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  className?: string;
}

export function RadioGroup({
  name,
  label,
  options,
  value,
  onChange,
  error,
  className = "",
}: RadioGroupProps) {
  return (
    <fieldset className={`w-full flex flex-col gap-1.5 ${className}`}>
      {label && (
        <legend className="text-sm font-medium text-foreground mb-1">
          {label}
        </legend>
      )}

      <div className="flex flex-col gap-1">
        {options.map((opt) => (
          <Radio
            key={opt.value}
            name={name}
            value={opt.value}
            label={opt.label}
            description={opt.description}
            disabled={opt.disabled}
            checked={value === opt.value}
            onChange={() => onChange(opt.value)}
          />
        ))}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-tertiary">
          {error}
        </p>
      )}
    </fieldset>
  );
}
