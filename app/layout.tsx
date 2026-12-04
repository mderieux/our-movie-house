import type { Metadata } from "next";
import Link from "next/link";
import {SITE_ORIGIN} from "./lib/seo";
import {policyConfig,policyLinks} from "./lib/policies";
import SiteHeader from "./components/site-header";
import BrandLogo from "./components/brand-logo";
import "./globals.css";
import "./mobile-pages.css";
import "./collection-views.css";
import "./mobile-discovery.css";
import "./mobile-member-pages.css";
import "./mobile-secondary.css";
import "./member-home.css";
import "./guest-landing.css";
import "./design-consistency.css";

export const metadata: Metadata = {
  metadataBase:new URL(SITE_ORIGIN),
  manifest:"/manifest.webmanifest",
  applicationName:"Our Movie House",
  appleWebApp:{capable:true,title:"Movie House",statusBarStyle:"default"},
  icons:{icon:[{url:"/brand/omh-favicon.ico",type:"image/x-icon"},{url:"/brand/omh-icon-192.png",sizes:"192x192",type:"image/png"}],apple:[{url:"/brand/omh-icon-180.png",sizes:"180x180",type:"image/png"}]},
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
        <footer className="omh-credit-footer"><Link href="/" prefetch={false} className="omh-footer-brand"><BrandLogo variant="icon"/><span>Our Movie House</span></Link><Link href="/install">Add to Home Screen</Link> · <Link href="/about">About &amp; data sources</Link> · <Link href="/guide">Feature guide</Link> · <Link href="/image-credits">Image credits and licenses</Link>{(policyConfig().published||policyConfig().preview)&&<nav aria-label="Website policies" style={{display:"flex",justifyContent:"center",flexWrap:"wrap",gap:"8px 18px",marginTop:12}}>{policyLinks.map(([slug,label])=><Link key={slug} href={"/policies/"+slug}>{label}{!policyConfig().published?" (draft)":""}</Link>)}</nav>}</footer>
      </body>
    </html>
  );
}
