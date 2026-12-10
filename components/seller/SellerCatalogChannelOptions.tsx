"use client";

import { Checkbox } from "@/components/common/Checkbox";
import toast from "react-hot-toast";
import type {
  SellerCatalogChannel,
  SellerCatalogChannelSelections,
} from "@/services/listings";

const availableChannels: {
  channel: SellerCatalogChannel;
  label: string;
  description: string;
}[] = [
  {
    channel: "google",
    label: "Google Merchant Center",
    description: "Select this product for Ayokah’s next Google Merchant sync.",
  },
  {
    channel: "meta",
    label: "Facebook & Instagram",
    description: "Select this product for Ayokah’s next Meta catalog sync.",
  },
];

const comingSoonChannels = [
  { label: "Microsoft Shopping", message: "Microsoft Shopping sync is coming soon." },
  { label: "Pinterest", message: "Pinterest sync is coming soon." },
];

interface SellerCatalogChannelOptionsProps {
  value: SellerCatalogChannelSelections;
  disabled?: boolean;
  onChange: (channel: SellerCatalogChannel, enabled: boolean) => void;
}

export default function SellerCatalogChannelOptions({
  value,
  disabled = false,
  onChange,
}: SellerCatalogChannelOptionsProps) {
  return (
    <section className="space-y-3 rounded-xl border border-border bg-surface/50 p-4">
      <div>
        <h3 className="font-semibold text-foreground">Product catalog feeds</h3>
        <p className="mt-1 text-sm text-muted">
          Choose which catalogs Ayokah should include this product in.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {availableChannels.map(({ channel, label, description }) => (
          <Checkbox
            key={channel}
            label={label}
            description={description}
            checked={value[channel]}
            disabled={disabled}
            onChange={(event) => onChange(channel, event.target.checked)}
          />
        ))}
        {comingSoonChannels.map(({ label, message }) => (
          <button
            key={label}
            type="button"
            disabled={disabled}
            onClick={() => toast(message)}
            className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2 text-left text-sm text-muted transition-colors hover:bg-surface disabled:opacity-50"
          >
            <span>{label}</span>
            <span className="shrink-0 rounded-full bg-surface px-2 py-1 text-[11px] font-medium">
              Coming soon
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
