import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";

const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], adjustFontFallback: false });

export const metadata: Metadata = {
  title: { default: "Helper", template: "%s · Helper" },
  description: "Post a bill you need help with, or swipe through requests and sponsor someone.",
  appleWebApp: { capable: true, title: "Helper", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#f3eeea", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" className={mono.variable}>
      <head>
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
