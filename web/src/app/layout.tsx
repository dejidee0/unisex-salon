import type { Metadata, Viewport } from "next";
import { site } from "@/config/site";
import "./globals.css";

export const metadata: Metadata = {
  title: site.name,
  description: "Dreadlocs and unisex hair in Nigeria.",
  // Stays off until production launch is approved.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#080808", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG">
      <body>{children}</body>
    </html>
  );
}
