import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Cairo } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/layout/providers";
import { Toaster } from "@/components/ui/sonner";
import { CursorEffect } from "@/components/effects/cursor-effect";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Limenilla — Sweets Shop Manager",
    template: "%s | Limenilla",
  },
  description:
    "Professional sweets shop management system for products, ingredients, recipes, and inventory.",
  keywords: ["sweets", "shop", "management", "inventory", "recipes"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        {/* Runs synchronously before paint — prevents RTL flash on refresh */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var l=localStorage.getItem('limenilla:locale');if(l==='ar'){document.documentElement.setAttribute('dir','rtl');document.documentElement.setAttribute('lang','ar');}}catch(e){}})();`,
          }}
        />
      </head>
      <body
        className={`${inter.variable} ${cairo.variable} font-sans`}
        suppressHydrationWarning
      >
        <Providers>
          {children}
          <Toaster richColors position="top-right" />
          <CursorEffect />
        </Providers>
      </body>
    </html>
  );
}
