import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Your Wishlist",
  description: "View the items you have saved to your Àyòkáh wishlist.",
  alternates: { canonical: "/wishlist" },
  robots: { index: false, follow: false },
};

export default function WishlistLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}
