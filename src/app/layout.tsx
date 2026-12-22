import type { Metadata, Viewport } from "next";
import { Anybody } from "next/font/google";
import "./globals.css";

const display = Anybody({ variable: "--font-anybody", subsets: ["latin", "latin-ext"], axes: ["wdth"], adjustFontFallback: false });

export const metadata: Metadata = {
  title: { default: "Helper", template: "%s · Helper" },
  description: "Post a bill you need help with, or swipe through requests and sponsor someone.",
  appleWebApp: { capable: true, title: "Helper", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#f9c215", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" className={display.variable}>
      <head>
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        {/* Breaks up the edges of anything stamped, like ink on paper. */}
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="3" result="grain" />
            <feColorMatrix in="grain" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.4" result="holes" />
            <feComposite in="SourceGraphic" in2="holes" operator="in" />
          </filter>
        </svg>
      </body>
    </html>
  );
}
