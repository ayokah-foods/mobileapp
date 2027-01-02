"use client";

import { Checkbox } from "@/components/common/Checkbox";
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
        <Checkbox
          label="Shared to Pinterest"
          description="Ayokah shares this product on Pinterest on your behalf."
          checked
          disabled
          onChange={() => undefined}
        />
      </div>
    </section>
  );
}
