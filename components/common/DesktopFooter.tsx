"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail, MessageCircle, Phone } from "lucide-react";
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
  { label: "Wishlist", href: "/wishlist" },
  { label: "Services", href: "/items?type=service" },
  { label: "Products", href: "/items?type=product" },
  { label: "Categories", href: "/categories" },
  { label: "Contact Us", href: "/contact-us" },
  { label: "About Us", href: "/about-us" },
];

const DEFAULT_SUPPORT_LINKS: FooterLinkItem[] = [
  { label: "FAQ", href: "/faq" },
  { label: "Cart", href: "/cart" },
  { label: "Report item", href: "/report-item" },
  { label: "Track Order", href: "/account/track" },
  { label: "How to order item", href: "/how-to-order" },
  { label: "Shipping & Delivery", href: "/shipping" },
];

const DEFAULT_LEGAL_LINKS: FooterLinkItem[] = [
  { label: "Cookie Policy", href: "/cookies" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Delete Account", href: "/delete-account" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Refund & Return Policy", href: "/returns" },
  { label: "Become a Seller", href: "/become-a-seller" },
  { label: "Service Provider", href: "/service-provider" },
];

const subscribeToYear = () => () => {};
const getCurrentYear = () => new Date().getFullYear();

type SocialPlatform =
  | "facebook"
  | "tiktok"
  | "instagram"
  | "whatsapp"
  | "phone"
  | "youtube";

const SOCIAL_LINKS: {
  label: string;
  href: string;
  platform: SocialPlatform;
}[] = [
  {
    label: "Facebook",
    href: "https://www.facebook.com/ayokahmarketplace",
    platform: "facebook",
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@ayokahmarketplace",
    platform: "tiktok",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/ayokahmarketplace",
    platform: "instagram",
  },
  {
    label: "WhatsApp",
    href: "https://wa.me/2349018954943",
    platform: "whatsapp",
  },
  {
    label: "Call Àyòkáh",
    href: "tel:+2349018954943",
    platform: "phone",
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/@ayokahmarketplace",
    platform: "youtube",
  },
];

function SocialIcon({ platform }: { platform: SocialPlatform }) {
  const iconProps = {
    "aria-hidden": true as const,
    className: "size-[19px]",
    viewBox: "0 0 24 24",
  };

  switch (platform) {
    case "facebook":
      return (
        <svg {...iconProps} fill="currentColor">
          <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8h3.4Z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg {...iconProps} fill="currentColor">
          <path d="M19.6 6.7a5.6 5.6 0 0 1-3.4-3.4 6 6 0 0 1-.3-1.7h-3.5v13.6a2.9 2.9 0 1 1-2-2.8V8.8a6.7 6.7 0 1 0 5.5 6.6V8.5a9.1 9.1 0 0 0 5.3 1.7V6.8a5.6 5.6 0 0 1-1.6-.1Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg {...iconProps} fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg {...iconProps} fill="currentColor">
          <path d="M20.5 3.5A11.8 11.8 0 0 0 12.1 0C5.5 0 .2 5.3.2 11.9c0 2.1.5 4.1 1.6 5.9L.1 24l6.3-1.7a11.9 11.9 0 0 0 5.7 1.5h.1c6.5 0 11.8-5.4 11.8-11.9a11.8 11.8 0 0 0-3.5-8.4Zm-8.4 18.3h-.1a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.7-.2-.3a9.9 9.9 0 0 1-1.5-5.3c0-5.4 4.4-9.9 9.9-9.9a9.8 9.8 0 0 1 7 2.9 9.8 9.8 0 0 1 2.9 7c0 5.4-4.5 9.9-9.9 9.9Zm5.4-7.4c-.3-.1-1.8-.9-2.1-1-.3-.1-.5-.1-.7.2l-.9 1.1c-.2.2-.4.2-.7.1a8.1 8.1 0 0 1-2.4-1.5 9 9 0 0 1-1.6-2c-.2-.3 0-.5.1-.6l.5-.6.3-.5c.1-.2 0-.4 0-.6l-.9-2.2c-.2-.6-.5-.5-.7-.5H7.8c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5l1.7.6c.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.3-.6-.4Z" />
        </svg>
      );
    case "phone":
      return <Phone size={19} strokeWidth={2} aria-hidden="true" />;
    case "youtube":
      return (
        <svg {...iconProps} fill="currentColor">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6z" />
        </svg>
      );
  }
}

export function DesktopFooter({
  companyName = "Àyòkáh UK Ltd",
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
  const currentYear = React.useSyncExternalStore(
    subscribeToYear,
    getCurrentYear,
    () => null,
  );

  const whatsappHref = buildWhatsAppSupportUrl(
    {
      pathname: "/contact-us",
      pageTitle: "Desktop Footer Support",
      product: activeProduct,
      customerName,
      cartCount,
    },
    supportWhatsappNumber,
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
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-primary transition-colors w-fit"
              >
                <MessageCircle size={15} className="text-primary shrink-0" />
                <span>WhatsApp Support: {supportPhoneDisplay}</span>
              </a>
            </div>

            <nav aria-label="Àyòkáh social media and contact">
              <ul className="flex flex-wrap items-center gap-3">
                {SOCIAL_LINKS.map(({ label, href, platform }) => (
                  <li key={label}>
                    <a
                      href={
                        platform === "whatsapp"
                          ? whatsappHref
                          : platform === "phone"
                            ? `tel:${supportPhoneDisplay.replace(/[^\d+]/g, "")}`
                            : href
                      }
                      aria-label={label}
                      title={label}
                      className="ayokah-social-link inline-flex size-11 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                      rel={
                        platform === "phone" ? undefined : "noopener noreferrer"
                      }
                    >
                      <SocialIcon platform={platform} />
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <a
              href="https://play.google.com/store/apps/details?id=co.uk.ayokah.mobile"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Download Àyòkáh on Google Play"
              className="inline-flex w-fit rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Image
                src="/google-play-badge.png"
                alt="Get it on Google Play"
                width={646}
                height={250}
                className="h-12 w-auto"
              />
            </a>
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
              Customer Care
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
            &copy; {currentYear ? `${currentYear} ` : ""}
            {companyName}. All rights reserved.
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
