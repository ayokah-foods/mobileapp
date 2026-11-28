import type { Metadata } from "next";
import { FaqSection } from "@/components/faq/FaqSection";

export const metadata: Metadata = {
  title: "Frequently Asked Questions (FAQ)",
  description:
    "Answers for Àyòkáh customers, sellers, and delivery riders on orders, shipping, returns, store verification, and payouts.",
  alternates: {
    canonical: "/faq",
  },
};

export default function FaqPage() {
  return <FaqSection />;
}
