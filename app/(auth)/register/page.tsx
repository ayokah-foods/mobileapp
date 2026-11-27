import type { Metadata } from "next";
import { SellerRegistrationForm } from "@/components/auth/SellerRegistrationForm";

export const metadata: Metadata = {
  title: "Register as a seller",
  description:
    "Create your Àyòkáh seller account and bring your products or services to our marketplace.",
  alternates: { canonical: "/register" },
  openGraph: {
    type: "website",
    url: "/register",
    title: "Register as a seller on Àyòkáh",
    description:
      "Create your seller account and take the first step towards reaching new customers.",
  },
};

export default function RegisterPage() {
  return <SellerRegistrationForm />;
}