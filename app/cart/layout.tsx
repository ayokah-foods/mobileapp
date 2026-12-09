import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Your Cart",
  description: "Review items in your Àyòkáh cart before checkout.",
  alternates: { canonical: "/cart" },
  robots: { index: false, follow: false },
};

export default function CartLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}
