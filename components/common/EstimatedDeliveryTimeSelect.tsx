"use client";

import { useState } from "react";
import { InputGroup } from "@/components/common/InputGroup";
import { SelectDropdown } from "@/components/common/SelectDropdown";

interface EstimatedDeliveryTimeSelectProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const durationOptions = Array.from({ length: 30 }, (_, index) => ({
  value: String(index + 1),
  label: String(index + 1),
}));

const units = [
  { value: "hour", label: "Hour" },
  { value: "day", label: "Day" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

function parseValue(value: string): { duration: string; unit: string } {
  const match = value.trim().match(/^(\d+)\s+(hour|day|month|year)s?$/i);
  if (!match) return { duration: "", unit: "" };
  return {
    duration: match[1],
    unit: match[2].toLowerCase(),
  };
}

export function EstimatedDeliveryTimeSelect({
  value,
  onChange,
  disabled = false,
}: EstimatedDeliveryTimeSelectProps) {
  const initialValue = parseValue(value);
  const [duration, setDuration] = useState(initialValue.duration);
  const [unit, setUnit] = useState(initialValue.unit);

  return (
    <InputGroup label="Estimated delivery time" overflowVisible>
      <SelectDropdown
        aria-label="Estimated delivery duration"
        value={duration}
        options={durationOptions}
        placeholder="Number"
        disabled={disabled}
        onChange={(event) => {
          const nextDuration = event.target.value;
          setDuration(nextDuration);
          if (unit) {
            onChange(
              `${nextDuration} ${unit}${nextDuration === "1" ? "" : "s"}`,
            );
          }
        }}
        containerClassName="min-w-28 flex-1"
        className="min-h-12! rounded-none! border-0! bg-transparent! focus:ring-0!"
      />
      <div className="w-px bg-border" />
      <SelectDropdown
        aria-label="Estimated delivery unit"
        value={unit}
        options={units.map((unit) => ({
          value: unit.value,
          label:
            duration === "1"
              ? unit.label
              : `${unit.label}s`,
        }))}
        placeholder="Unit"
        disabled={disabled}
        onChange={(event) => {
          const nextUnit = event.target.value;
          setUnit(nextUnit);
          if (duration) {
            onChange(
              `${duration} ${nextUnit}${duration === "1" ? "" : "s"}`,
            );
          }
        }}
        containerClassName="min-w-32 flex-1"
        className="min-h-12! rounded-none! border-0! bg-transparent! focus:ring-0!"
      />
    </InputGroup>
  );
}
