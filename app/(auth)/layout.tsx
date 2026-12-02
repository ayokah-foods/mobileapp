import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { AuthPromoCarousel } from "@/components/auth/AuthPromoCarousel";
import { Logo } from "@/components/common/Logo";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="auth-layout">
      <AuthPromoCarousel />
      <section className="auth-content-panel">
        <div className="auth-content-inner">
          <div className="mb-8 flex items-center justify-between gap-4">
            <Logo size="sm" />
            <Link
              href="/items"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
            >
              Explore marketplace
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {children}
        </div>
      </section>
    </div>
  );
}
