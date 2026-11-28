"use client";

import type { KeyboardEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/common/Button";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  itemLabel?: string;
  className?: string;
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = Number.MAX_SAFE_INTEGER,
  disabled = false,
  itemLabel = "item",
  className = "",
}: QuantityStepperProps) {
  const safeValue = Math.max(min, Math.min(max, value));
  const decreaseDisabled = disabled || safeValue <= min;
  const increaseDisabled = disabled || safeValue >= max;

  const updateValue = (nextValue: number) => {
    if (disabled) return;
    onChange(Math.max(min, Math.min(max, nextValue)));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault();
      updateValue(safeValue - 1);
    }
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      event.preventDefault();
      updateValue(safeValue + 1);
    }
    if (event.key === "Home") {
      event.preventDefault();
      updateValue(min);
    }
    if (event.key === "End") {
      event.preventDefault();
      updateValue(max);
    }
  };

  return (
    <div
      role="spinbutton"
      aria-label={`Quantity for ${itemLabel}`}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={safeValue}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={handleKeyDown}
      className={`inline-flex h-11 items-center overflow-hidden rounded-xl border border-border bg-background shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/25 ${className}`}
    >
      <Button
        type="button"
        variant="ghost"
        aria-label={`Decrease ${itemLabel} quantity`}
        disabled={decreaseDisabled}
        onClick={() => updateValue(safeValue - 1)}
        className="h-11 min-h-11 w-11 shrink-0 rounded-none bg-primary/5 px-0! text-primary hover:bg-primary/10 hover:text-primary"
      >
        <Minus
          size={18}
          strokeWidth={2.5}
          className="size-4.5 shrink-0"
          aria-hidden="true"
        />
      </Button>
      <output
        aria-live="polite"
        className="flex h-11 min-w-12 items-center justify-center border-x border-border bg-surface/60 px-2 text-sm font-bold tabular-nums text-foreground"
      >
        {safeValue}
      </output>
      <Button
        type="button"
        variant="ghost"
        aria-label={`Increase ${itemLabel} quantity`}
        disabled={increaseDisabled}
        onClick={() => updateValue(safeValue + 1)}
        className="h-11 min-h-11 w-11 shrink-0 rounded-none bg-primary/5 px-0! text-primary hover:bg-primary/10 hover:text-primary"
      >
        <Plus
          size={18}
          strokeWidth={2.5}
          className="size-4.5 shrink-0"
          aria-hidden="true"
        />
      </Button>
    </div>
  );
}
