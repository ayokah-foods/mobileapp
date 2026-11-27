"use client";

import React, { forwardRef, useId } from "react";

export interface TextAreaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  showCount?: boolean;
  containerClassName?: string;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  (
    {
      label,
      error,
      helperText,
      showCount = false,
      maxLength,
      value,
      className = "",
      containerClassName = "",
      id,
      disabled,
      rows = 4,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const currentLength = typeof value === "string" ? value.length : 0;

    return (
      <div className={`w-full flex flex-col gap-1.5 ${containerClassName}`}>
        {label && (
          <label
            htmlFor={textareaId}
            className="text-sm font-medium text-foreground select-none"
          >
            {label}
          </label>
        )}

        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          aria-invalid={!!error}
          className={[
            "w-full rounded-xl bg-background text-foreground placeholder:text-muted",
            "text-[16px] leading-relaxed p-3.5 border outline-none resize-y",
            "transition-colors touch-manipulation",
            error
              ? "border-tertiary focus:ring-2 focus:ring-tertiary/25"
              : "border-border focus:border-primary focus:ring-2 focus:ring-primary/20",
            disabled ? "opacity-50 cursor-not-allowed bg-surface" : "",
            className,
          ].join(" ")}
          {...props}
        />

        <div className="flex items-center justify-between gap-2">
          {error ? (
            <p role="alert" className="text-xs font-medium text-tertiary">
              {error}
            </p>
          ) : helperText ? (
            <p className="text-xs text-muted">{helperText}</p>
          ) : (
            <span />
          )}

          {showCount && maxLength && (
            <span className="text-xs text-muted shrink-0">
              {currentLength}/{maxLength}
            </span>
          )}
        </div>
      </div>
    );
  }
);

TextArea.displayName = "TextArea";
