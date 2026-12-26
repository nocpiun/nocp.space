import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { siteName, siteDescription, siteKeywords, siteUrl } from "@nocp/shared";
import { siteOpenGraph } from "@/lib/metadata";
import { ThemeProvider } from "@/components/theme-provider";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { cn } from "@/lib/utils";

import "./globals.css";
import { googleSansCode, notoSansSC, notoSerifSC } from "@/lib/fonts";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  alternates: { canonical: "./" },
  openGraph: siteOpenGraph,
  twitter: { card: "summary_large_image", site: "@norcleeh" },
  title: siteName,
  description: siteDescription,
  authors: [{ name: "NriotHrreion", url: siteUrl }],
  keywords: siteKeywords,
  icons: "/static/icon.png"
};

export const viewport: Viewport = {
  themeColor: "#077955"
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-cn" suppressHydrationWarning>
      <head>
        <link rel="alternate" type="application/atom+xml" title="NBlog Atom Feed" href="https://nocp.space/rss/feed.xml"/>
        <link rel="alternate" type="application/feed+json" title="NBlog JSON Feed" href="https://nocp.space/rss/feed.json"/>

        {/* Google Analytics */}
        <Script async src="https://www.googletagmanager.com/gtag/js?id=G-4ZYGQ03SMX"/>
        <Script id="google-analytics">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-4ZYGQ03SMX');
          `}
        </Script>
        {/* Baidu Analytics */}
        <Script id="baidu-analytics">
          {`
            var _hmt = _hmt || [];
            (function() {
              var hm = document.createElement("script");
              hm.src = "https://hm.baidu.com/hm.js?620b212e2ea7f19ef49f3276fb1f286e";
              var s = document.getElementsByTagName("script")[0]; 
              s.parentNode.insertBefore(hm, s);
            })();
          `}
        </Script>
      </head>
      <body className={cn(googleSansCode.className, notoSansSC.variable, notoSerifSC.variable, "antialiased")}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange>
          <Navbar />
          <main>
            {children}
          </main>
          <Footer />
        </ThemeProvider>
        <Script src="https://unpkg.com/nriot-utils@latest/dist/index.js"/>
      </body>
    </html>
  );
}
