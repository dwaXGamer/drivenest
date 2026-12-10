import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.SITE_URL || "http://localhost:3400").replace(/\/+$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/hosting", "/trips", "/messages", "/notifications", "/account", "/favourites", "/doc", "/api"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
