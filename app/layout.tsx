import type { Metadata } from "next";
import SiteHeader from "./components/site-header";
import "./globals.css";

export const metadata: Metadata = {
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
