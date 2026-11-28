import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
    <Analytics />
    <Script
      src="https://www.googletagmanager.com/gtag/js?id=G-4LHWDF31BE"
      strategy="afterInteractive"
    />
    <Script id="google-analytics" strategy="afterInteractive">{`
      window.dataLayer = window.dataLayer || [];
      function gtag(){window.dataLayer.push(arguments);}
      gtag("js", new Date());
      gtag("config", "G-4LHWDF31BE");
    `}</Script>
    </>
  );
}
