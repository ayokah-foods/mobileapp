import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Elms_Sans } from "next/font/google";
import { AppShell } from "@/components/common/AppShell";
import "./globals.css";

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
  fallback: ["Arial", "Helvetica", "sans-serif"],
});

const elmsSans = Elms_Sans({
  subsets: ["latin"],
  variable: "--font-elms-sans",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Arial", "Helvetica", "sans-serif"],
});

const SITE_URL = "https://ayokah.co.uk";
const ORGANIZATION_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Àyòkáh",
      alternateName: ["Ayokah", "Ayokah UK", "Ayoka Eats"],
      url: SITE_URL,
      logo: `${SITE_URL}/android-chrome-512x512.png`,
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        "@id": `${SITE_URL}/#merchant-return-policy`,
        applicableCountry: "GB",
        returnPolicyCategory:
          "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 7,
        returnPolicyUrl: `${SITE_URL}/returns`,
        description:
          "Eligible non-perishable items may be returned within 7 days of delivery. Perishable or damaged items must be reported within 24 hours. Exceptions apply; see the full return policy.",
      },
      hasShippingService: {
        "@type": "ShippingService",
        "@id": `${SITE_URL}/#uk-shipping`,
        name: "UK standard shipping",
        description: "Flat £4 delivery per product shipment within the UK.",
        fulfillmentType: "https://schema.org/FulfillmentTypeDelivery",
        shippingConditions: [
          {
            "@type": "ShippingConditions",
            shippingDestination: {
              "@type": "DefinedRegion",
              addressCountry: "GB",
            },
            shippingRate: {
              "@type": "MonetaryAmount",
              value: 4,
              currency: "GBP",
            },
            transitTime: {
              "@type": "ServicePeriod",
              duration: {
                "@type": "QuantitativeValue",
                minValue: 1,
                maxValue: 3,
                unitCode: "DAY",
              },
              businessDays: [
                "https://schema.org/Monday",
                "https://schema.org/Tuesday",
                "https://schema.org/Wednesday",
                "https://schema.org/Thursday",
                "https://schema.org/Friday",
              ],
            },
          },
        ],
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Àyòkáh",
      alternateName: ["Ayokah", "Ayokah UK", "Ayoka Eats"],
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en-GB",
    },
  ],
}).replace(/</g, "\\u003c");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Àyòkáh — Source From the Roots of Africa",
    template: "%s | Àyòkáh",
  },
  description:
"Shop Àyòkáh (Ayokah UK) for authentic African groceries, snacks like chin-chin and ginger pap, skincare and radiance oils, and electronics across the UK and diaspora.",  applicationName: "Àyòkáh",
  manifest: "/site.webmanifest",
  keywords: [
    "Àyòkáh",
    "Ayokah",
    "Ayokah UK",
    "Ayoka Eats",
    "African groceries",
    "African food UK",
    "West African snacks",
    "ginger pap",
    "chin-chin",
    "eggplant flour",
    "portable power station",
    "itel power station",
    "African fashion",
    "African personal care",
    "African marketplace UK",
    "African products",
    "African spices",
    "African staples",
    "African traditional foods",
    "African hair care",
    "African skincare",
    "radiance tone oil",
    "African wellness",
    "African health products",
    "African supplements",
    "African herbal remedies",
    "African fitness products",
    "African beauty products",
    "African marketplace",
    "African groceries UK",
    "African food",
    "Ankara fashion",
    "diaspora marketplace",
  ],
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Àyòkáh",
    title: "Àyòkáh — Source From the Roots of Africa",
    description:
      "Shop Àyòkáh (Ayokah UK) for authentic African groceries, snacks like chin-chin and ginger pap, skincare and radiance oils, and electronics across the UK and diaspora.",
    images: [
      {
        url: "/android-chrome-512x512.png",
        width: 512,
        height: 512,
        alt: "Àyòkáh Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Àyòkáh — Source From the Roots of Africa",
    description:
      "Shop Àyòkáh (Ayokah UK) for authentic African groceries, snacks like chin-chin and ginger pap, skincare and radiance oils, and electronics across the UK and diaspora.",
    images: ["/twitter_bg.png"],
  },
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon-180x180.png",
  },
  appleWebApp: {
    capable: true,
    title: "Àyòkáh",
    statusBarStyle: "default",
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
      : {}),
  },
  other: process.env.NEXT_PUBLIC_PINTEREST_SITE_VERIFICATION
    ? {
        "p:domain_verify":
          process.env.NEXT_PUBLIC_PINTEREST_SITE_VERIFICATION,
      }
    : {},
};

export const viewport: Viewport = {
  themeColor: "#b8640b",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${elmsSans.variable} ${bricolageGrotesque.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: ORGANIZATION_JSON_LD }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
