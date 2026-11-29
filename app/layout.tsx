import type { Metadata } from "next";
import {SITE_ORIGIN} from "./lib/seo";
import SiteHeader from "./components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase:new URL(SITE_ORIGIN),
  title: {
    default: "Our Movie House",
    template: "%s | Our Movie House",
  },
  description:
    "A community-driven home for classic movie lovers. Explore films, discover legendary performers, and celebrate cinema history.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <a className="omh-skip-link" href="#omh-page-content">Skip to content</a>
        <SiteHeader />
        <div id="omh-page-content" tabIndex={-1}>{children}</div>
      </body>
    </html>
  );
}
