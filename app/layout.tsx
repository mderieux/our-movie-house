
import type { Metadata } from "next";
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
      <body>{children}</body>
    </html>
  );
}
