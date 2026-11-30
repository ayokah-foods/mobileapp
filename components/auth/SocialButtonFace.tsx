import type { ReactNode } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

interface SocialButtonFaceProps {
  logo: ReactNode;
  label: string;
  loading?: boolean;
  disabled?: boolean;
}

const socialButtonClass =
  "group relative flex min-h-12 w-full items-center justify-center gap-3 overflow-hidden sm:justify-start rounded-2xl border border-border bg-background px-2 sm:px-3 text-left text-sm font-semibold text-foreground shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10 active:translate-y-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-60";

export function SocialButtonFace({
  logo,
  label,
  loading = false,
  disabled = false,
}: SocialButtonFaceProps) {
  return (
    <span
      className={`${socialButtonClass} ${disabled ? "opacity-60" : ""}`}
      aria-hidden="true"
    >
      <span className="absolute inset-0 -z-0 bg-linear-to-r from-primary/0 via-primary/5 to-primary/0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <span className="relative flex size-6 shrink-0 items-center justify-center">
        {loading ? (
          <Loader2 size={18} className="animate-spin text-primary" />
        ) : (
          logo
        )}
      </span>
      <span className="relative hidden min-w-0 flex-1 truncate sm:block">
        {label}
      </span>
      <ArrowRight
        size={16}
        className="relative mr-1 hidden shrink-0 text-muted sm:block transition duration-200 group-hover:translate-x-1 group-hover:text-primary"
      />
    </span>
  );
}
