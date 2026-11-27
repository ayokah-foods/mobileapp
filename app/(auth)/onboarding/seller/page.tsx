import type { Metadata } from "next";
import { SellerOnboardingForm } from "@/components/auth/SellerOnboardingForm";

export const metadata: Metadata = {
  title: "Complete seller setup",
  description:
    "Set up your Àyòkáh storefront, verify your identity, and choose where to receive payouts.",
  robots: { index: false, follow: false },
};

export default function SellerOnboardingPage() {
  return <SellerOnboardingForm />;
}
