"use client";

import { Checkbox } from "@/components/common/Checkbox";
import Link from "next/link";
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
        <Link
          href="/seller/channels/meta#microsoft"
          className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-surface"
        >
          Microsoft Shopping
        </Link>
        <Link
          href="/seller/channels/meta#pinterest"
          className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-surface"
        >
          Pinterest
        </Link>
      </div>
    </section>
  );
}
