"use client";

import {
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";

const OTP_LENGTH = 6;

interface OtpCodeInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

export function OtpCodeInput({
  value,
  onChange,
  disabled = false,
}: OtpCodeInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const distributeDigits = (digits: string[]) => {
    const next = Array.from({ length: OTP_LENGTH }, (_, index) =>
      digits[index] ?? "",
    );
    onChange(next);
    const focusIndex = Math.min(digits.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  const handleChange = (index: number, input: string) => {
    const digits = input.replace(/\D/g, "");
    if (digits.length > 1) {
      distributeDigits(digits.slice(0, OTP_LENGTH).split(""));
      return;
    }

    const next = Array.from({ length: OTP_LENGTH }, (_, position) =>
      value[position] ?? "",
    );
    next[index] = digits;
    onChange(next);
    if (digits && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (
    event: ClipboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    const digits = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!digits) return;

    event.preventDefault();
    if (digits.length === 1) {
      handleChange(index, digits);
      return;
    }
    distributeDigits(digits.slice(0, OTP_LENGTH).split(""));
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      if (value[index]) {
        handleChange(index, "");
      } else if (index > 0) {
        handleChange(index - 1, "");
        inputRefs.current[index - 1]?.focus();
      }
    } else if (event.key === "Delete") {
      event.preventDefault();
      handleChange(index, "");
    } else if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-foreground">
        6-digit code
      </legend>
      <div className="grid grid-cols-6 gap-2 sm:gap-3">
        {Array.from({ length: OTP_LENGTH }, (_, index) => (
          <input
            key={index}
            ref={(element) => {
              inputRefs.current[index] = element;
            }}
            aria-label={`Code digit ${index + 1} of ${OTP_LENGTH}`}
            autoComplete={index === 0 ? "one-time-code" : "off"}
            disabled={disabled}
            inputMode="numeric"
            maxLength={OTP_LENGTH}
            pattern="[0-9]*"
            type="text"
            value={value[index] ?? ""}
            onChange={(event) => handleChange(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            onPaste={(event) => handlePaste(event, index)}
            className="h-14 min-w-0 rounded-xl border border-border bg-background text-center text-xl font-semibold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
          />
        ))}
      </div>
    </fieldset>
  );
}
