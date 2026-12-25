import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/config/site";
import "./globals.css";

// Noto Serif Display and Fira Sans, cut to what this site uses. See scripts/art/fonts.mjs.
const display = localFont({ src: "../fonts/display.woff2", weight: "500", variable: "--face-display", adjustFontFallback: "Times New Roman" });
const text = localFont({ src: [{ path: "../fonts/text-400.woff2", weight: "400" }, { path: "../fonts/text-500.woff2", weight: "500" }], variable: "--face-text" });

const host = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
const about = "Dreadlocs, braids, barbing, wigs, colour, nails and skin. A unisex salon in Nigeria for men and women.";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? (host ? `https://${host}` : "http://localhost:3000")),
  title: { default: `${site.name}: unisex salon`, template: `%s | ${site.shortName}` },
  description: about,
  openGraph: { type: "website", siteName: site.name, locale: "en_NG", images: [{ url: "/brand/share.jpg", width: 1200, height: 630, alt: "Four people with finished hair. AI style inspiration." }] },
  twitter: { card: "summary_large_image" },
  // Stays off until the public launch is approved.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#080706", colorScheme: "dark", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" className={`${display.variable} ${text.variable}`}>
      <body>
        <a href="#main" className="sr-only z-50 bg-gold px-5 py-3 text-ground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to the page</a>
        {children}
      </body>
    </html>
  );
}
