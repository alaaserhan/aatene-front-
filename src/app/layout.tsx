import { Metadata } from "next";
import { AuthBootProvider } from "@/src/auth/context";
import { getServerAuth } from "@/src/auth/server";
import { AuthHydrator } from "@/src/components/providers/AuthHydrator";
import { SettingsHydrator } from "@/src/components/providers/SettingsHydrator";
import { QueryProvider } from "@/src/components/providers/QueryProvider";
import { MetaPixel } from "@/src/components/providers/MetaPixel";
import { GoogleAnalytics } from "@/src/components/providers/GoogleAnalytics";
import { TikTokPixel } from "@/src/components/providers/TikTokPixel";
import { Toaster } from "sonner";
import { Suspense } from "react";
import React from "react";
import Script from "next/script";
import localFont from "next/font/local";
import { SITE_NAME, SITE_URL, DEFAULT_OG_IMAGE } from "@/src/lib/seo.config";
import "./globals.css";
// Side-effect import: registers store-context's onSignOut listener at boot.
import "@/src/store-context";
import { BASE_URL } from "../lib/config";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "أعطيني - منصة إلكترونية تربط بين مزوّدي الخدمات وبائعي المنتجات المحليين مع الزبائن. اكتشف خدمات ومنتجات محلية بسهولة وسرعة.",
  icons: {
    icon: "/icons/favicon.svg",
    shortcut: "/icons/favicon.svg",
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: SITE_NAME,
    description:
      "أعطيني - منصة إلكترونية تربط بين مزوّدي الخدمات وبائعي المنتجات المحليين مع الزبائن.",
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description:
      "أعطيني - منصة إلكترونية تربط بين مزوّدي الخدمات وبائعي المنتجات المحليين مع الزبائن.",
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "q3lMlApZpe4wsRHYWI9_OMwQ2R2aZQOJ3ZNYIIcG8f8",
  },
};

const pingAr = localFont({
  src: [
    {
      path: "./fonts/pingar-lt-regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/pingar-lt-medium.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/pingar-lt-bold.otf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-ping-ar",
  display: "swap",
  fallback: ["Tahoma", "Arial", "sans-serif"],
  /**
   * preload: true injects <link rel="preload"> for every weight; Chrome warns if a file
   * isn't painted within seconds of load (e.g. a chat page using mostly Regular at first).
   * false removes the warning while fonts still load via @font-face on demand (with display: swap).
   */
  preload: false,
  adjustFontFallback: "Arial",
});

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Read the token cookie on the server so first-paint HTML reflects auth state.
  const { isLoggedIn } = await getServerAuth();

  return (
    <html
      // TODO: lang should be dynamic
      lang="ar"
      dir="rtl"
      className={pingAr.variable}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href={BASE_URL} />
        <link rel="dns-prefetch" href={BASE_URL} />

        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://connect.facebook.net" />
      </head>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <Script
          id="gtm-external"
          strategy="afterInteractive"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-MMFGHD7W"
        />
        <Script id="gtm-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>

        <Suspense fallback={null}>
          <MetaPixel />
          <GoogleAnalytics />
          <TikTokPixel />
        </Suspense>

        <QueryProvider>
          <AuthBootProvider initialIsLoggedIn={isLoggedIn}>
            <Suspense fallback={null}>
              <AuthHydrator />
              <SettingsHydrator />
            </Suspense>
            {children}
          </AuthBootProvider>
        </QueryProvider>

        <Toaster richColors dir="rtl" position="top-right" />
        <Script
          id="register-sw"
          strategy="lazyOnload"
        >{`if('serviceWorker'in navigator){navigator.serviceWorker.register('/sw.js')}`}</Script>
      </body>
    </html>
  );
}