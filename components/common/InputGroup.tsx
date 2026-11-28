import type { ReactNode } from "react";

interface InputGroupProps {
  label: string;
  helperText?: ReactNode;
  children: ReactNode;
  overflowVisible?: boolean;
}

export function InputGroup({
  label,
  helperText,
  children,
  overflowVisible = false,
}: InputGroupProps) {
  return (
    <fieldset className="w-full space-y-1.5">
      <legend className="text-sm font-medium text-foreground">{label}</legend>
      <div
        className={`flex min-h-12 w-full rounded-xl border border-border bg-background focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 ${
          overflowVisible ? "overflow-visible" : "overflow-hidden"
        }`}
      >
        {children}
      </div>
      {helperText}
    </fieldset>
  );
}
