import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/auth/", "/onboarding", "/profile"],
      },
    ],
    sitemap: "https://aurora-business-hub.vercel.app/sitemap.xml",
    host: "https://aurora-business-hub.vercel.app",
  };
}
