import type { MetadataRoute } from "next";

const SITE_URL = "https://ayokah.co.uk";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin/",
          "/seller/",
          "/account/",
          "/checkout/",
          "/cart",
          "/callback/",
          "/chat/",
          "/confirm-otp",
          "/forgot-password",
          "/login",
          "/register",
          "/reset-password",
          "/onboarding/",
          "/verify-email",
          "/verify-otp",
          "/wishlist",
          "/v2/auth"
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
