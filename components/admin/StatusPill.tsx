type Tone = "good" | "warn" | "bad" | "neutral";

const TONES: Record<Tone, string> = {
  good: "bg-stock-high-surface text-stock-high",
  warn: "bg-stock-medium-surface text-stock-medium",
  bad: "bg-stock-low-surface text-stock-low",
  neutral: "bg-surface text-muted",
};

const STATUS_TONE: Record<string, Tone> = {
  active: "good",
  approved: "good",
  verified: "good",
  paid: "good",
  delivered: "good",
  succeeded: "good",
  submitted: "good",
  booked: "good",
  booking: "warn",
  booking_failed: "bad",
  requested: "warn",
  received: "warn",
  pending: "warn",
  pending_sync: "warn",
  pending_removal: "warn",
  processing: "warn",
  shipped: "warn",
  vacation: "warn",
  draft: "warn",
  inactive: "bad",
  suspended: "bad",
  rejected: "bad",
  failed: "bad",
  cancelled: "bad",
  refunded: "bad",
  disputed: "bad",
};

export const humanise = (value: string) =>
  value.replaceAll("_", " ").replace(/^./, (char) => char.toUpperCase());

export function StatusPill({
  status,
  tone,
}: {
  status: string;
  tone?: Tone;
}) {
  const resolved = tone ?? STATUS_TONE[status.toLowerCase()] ?? "neutral";
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[resolved]}`}
    >
      {humanise(status.toLowerCase())}
    </span>
  );
}
