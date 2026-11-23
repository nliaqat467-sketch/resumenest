import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/onboarding", "/api/", "/auth/", "/reset-password", "/verify-email", "/admin", "/checkout", "/billing", "/invoices", "/editor", "/maintenance", "/design-system"] },
    sitemap: `${publicEnv.siteUrl}/sitemap.xml`,
  };
}
