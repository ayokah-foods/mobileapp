import type { Metadata } from "next";
import { ContactUsSection } from "@/components/contact/ContactUsSection";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with Àyòkáh Marketplace support via WhatsApp, email, or our contact form for orders, seller onboarding, and partnerships.",
  alternates: {
    canonical: "/contact-us",
  },
};

export default function ContactPage() {
  return <ContactUsSection />;
}
