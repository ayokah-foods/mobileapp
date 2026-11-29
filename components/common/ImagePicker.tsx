"use client";

import Image from "next/image";
import { ImagePlus, Upload, X } from "lucide-react";
import { useState, type ChangeEvent, type ReactNode } from "react";

export interface ImagePickerItem {
  id: string;
  url: string;
  alt: string;
}

interface ImagePickerProps {
  label?: string;
  items: ImagePickerItem[];
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: (id: string) => void;
  disabled?: boolean;
  addDisabled?: boolean;
  maxFiles?: number;
  minFiles?: number;
  accept?: string;
  helperText?: string;
  error?: string;
  badge?: (index: number) => ReactNode;
}

function ImagePreview({ item }: { item: ImagePickerItem }) {
  const [unavailable, setUnavailable] = useState(false);

  if (unavailable) {
    return (
      <span className="flex h-full items-center justify-center p-2 text-center text-xs text-muted">
        Preview unavailable
      </span>
    );
  }

  return (
    <Image
      src={item.url}
      alt={item.alt}
      fill
      unoptimized
      sizes="(max-width: 640px) 33vw, 110px"
      className="object-cover"
      onError={() => setUnavailable(true)}
    />
  );
}

export function ImagePicker({
  label = "Images",
  items,
  onChange,
  onRemove,
  disabled = false,
  addDisabled = false,
  maxFiles = 7,
  minFiles = 1,
  accept = "image/*",
  helperText,
  error,
  badge,
}: ImagePickerProps) {
  const canAdd = !disabled && !addDisabled && items.length < maxFiles;
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium text-foreground">{label}</legend>
      <label
        className={`flex min-h-28 cursor-pointer items-center justify-center rounded-2xl border border-dashed p-5 text-center transition-colors ${
          canAdd
            ? "border-primary/40 bg-primary/5 hover:border-primary hover:bg-primary/10"
            : "cursor-not-allowed border-border bg-surface opacity-60"
        }`}
      >
        <input
          type="file"
          accept={accept}
          multiple
          disabled={!canAdd}
          onChange={onChange}
          className="sr-only"
        />
        <span className="flex flex-col items-center gap-2">
          <span className="flex size-11 items-center justify-center rounded-xl bg-background text-primary shadow-sm">
            <Upload size={20} aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold text-foreground">
            {items.length ? "Add more images" : "Choose product images"}
          </span>
        </span>
      </label>

      {helperText && <p className="text-xs text-muted">{helperText}</p>}
      {error && (
        <p role="alert" className="text-sm font-medium text-tertiary">
          {error}
        </p>
      )}

      {items.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
          {items.map((item, index) => (
            <div
              key={item.id}
              className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-surface"
            >
              <ImagePreview item={item} />
              {badge?.(index)}
              <button
                type="button"
                aria-label={`Remove ${item.alt}`}
                disabled={disabled}
                onClick={() => onRemove(item.id)}
                className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-full bg-background/95 text-foreground shadow-sm transition-colors hover:text-tertiary disabled:opacity-50"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {items.length < minFiles && (
        <p className="flex items-center gap-2 text-xs text-muted">
          <ImagePlus size={15} aria-hidden="true" />
          At least {minFiles} images are required.
        </p>
      )}
    </fieldset>
  );
}
