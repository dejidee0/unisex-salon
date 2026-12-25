import type { MetadataRoute } from "next";

/** Closed to search engines until the public launch is approved. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
