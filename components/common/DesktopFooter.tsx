"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Globe, Mail } from "lucide-react";
import { Logo } from "./Logo";
import {
  buildWhatsAppSupportUrl,
  type ActiveProductContext,
} from "@/lib/whatsappSupport";

export interface FooterLinkItem {
  label: string;
  href: string;
}

export interface DesktopFooterProps {
  companyName?: string;
  contactEmail?: string;
  supportPhoneDisplay?: string;
  supportWhatsappNumber?: string;
  activeProduct?: ActiveProductContext | null;
  customerName?: string | null;
  cartCount?: number;
  companyLinks?: FooterLinkItem[];
  supportLinks?: FooterLinkItem[];
  legalLinks?: FooterLinkItem[];
}

const DEFAULT_COMPANY_LINKS: FooterLinkItem[] = [
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
  { label: "Categories", href: "/categories" },
  { label: "Wishlist", href: "/wishlist" },
];

const DEFAULT_SUPPORT_LINKS: FooterLinkItem[] = [
  { label: "Shipping & Delivery", href: "/shipping" },
  { label: "Track Order", href: "/track-order" },
  { label: "FAQ", href: "/faq" },
  { label: "Cart", href: "/cart" },
];

const DEFAULT_LEGAL_LINKS: FooterLinkItem[] = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Cookie Policy", href: "/cookies" },
  { label: "Refund & Return Policy", href: "/refunds" },
  { label: "App & Store Disclosures", href: "/store-disclosures" },
];

export function DesktopFooter({
  companyName = "Àyòkáh",
  contactEmail = "support@ayokah.co.uk",
  supportPhoneDisplay = "+234 901 895 4943",
  supportWhatsappNumber = "2349018954943",
  activeProduct = null,
  customerName = null,
  cartCount = 0,
  companyLinks = DEFAULT_COMPANY_LINKS,
  supportLinks = DEFAULT_SUPPORT_LINKS,
  legalLinks = DEFAULT_LEGAL_LINKS,
}: DesktopFooterProps) {
  const currentYear = new Date().getFullYear();

  const whatsappHref = buildWhatsAppSupportUrl(
    {
      pathname: "/contact",
      pageTitle: "Desktop Footer Support",
      product: activeProduct,
      customerName,
      cartCount,
    },
    supportWhatsappNumber
  );

  return (
    <footer
      aria-label="Site footer"
      className="ayokah-footer hidden md:block w-full mt-auto"
    >
      {/* African woven geometric accent ribbon */}
      <div className="ayokah-kente-strip" aria-hidden="true" />

      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Main 4-Column Grid */}
        <div className="grid grid-cols-12 gap-8 pb-10 border-b border-border">
          {/* Brand & Compliance Summary */}
          <div className="col-span-4 flex flex-col gap-4 pr-4">
            <Logo size="md" showTagline />
            <p className="text-sm text-muted leading-relaxed">
              Connecting customers with authentic African groceries, staples,
              spices, prepared foods, fashion, and personal care across the UK,
              Africa, and the global diaspora.
            </p>

            <div className="flex flex-col gap-2 text-xs text-foreground/90 pt-1">
              <a
                href={`mailto:${contactEmail}`}
                className="inline-flex items-center gap-2 hover:text-primary transition-colors w-fit"
              >
                <Mail size={15} className="text-primary shrink-0" />
                <span>{contactEmail}</span>
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-primary transition-colors w-fit"
              >
                <Globe size={15} className="text-primary shrink-0" />
                <span>WhatsApp Support: {supportPhoneDisplay}</span>
              </a>
            </div>
          </div>

          {/* Company Column */}
          <div className="col-span-2 flex flex-col gap-3">
            <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-foreground">
              Marketplace
            </h2>
            <ul className="flex flex-col gap-2.5 text-sm">
              {companyLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-muted hover:text-primary transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Care & Shipping Column */}
          <div className="col-span-3 flex flex-col gap-3">
            <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-foreground">
              Customer Care &amp; Shipping
            </h2>
            <ul className="flex flex-col gap-2.5 text-sm">
              {supportLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-muted hover:text-primary transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal & Store Review Requirements Column */}
          <div className="col-span-3 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-primary shrink-0" />
              <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-foreground">
                Legal &amp; Policies
              </h2>
            </div>
            <ul className="flex flex-col gap-2.5 text-sm">
              {legalLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-muted hover:text-primary transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Transparency Bar */}
        <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-muted">
          <p>
            &copy; {currentYear} {companyName}. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/privacy"
              className="hover:text-foreground transition-colors"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="hover:text-foreground transition-colors"
            >
              Terms
            </Link>
            <Link
              href="/cookies"
              className="hover:text-foreground transition-colors"
            >
              Cookies
            </Link>
            <Link
              href="/shipping"
              className="hover:text-foreground transition-colors"
            >
              Shipping
            </Link>
            <Link
              href="/faq"
              className="hover:text-foreground transition-colors"
            >
              FAQ
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
