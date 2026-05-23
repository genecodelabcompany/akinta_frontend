import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "KINTA - African Commerce OS", template: "%s | KINTA" },
  description: "Africa's commerce operating system for sellers, customers, and logistics partners.",
  keywords: ["commerce", "Africa", "Ghana", "marketplace", "ecommerce", "WhatsApp shop"],
  openGraph: {
    type: "website",
    locale: "en_GH",
    siteName: "KINTA",
    title: "KINTA - African Commerce OS",
    description: "Sell, buy, and track orders across Africa with WhatsApp, Paystack, and AI.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={`${inter.className} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
