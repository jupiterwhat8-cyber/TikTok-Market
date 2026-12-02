import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { LanguageProvider } from "@/components/language-provider";

export const metadata: Metadata = {
  title: "Tiktok Market — Reseller Marketplace",
  description: "Discover products, build your storefront, and manage seller orders with Tiktok Market.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><LanguageProvider><AppShell>{children}</AppShell></LanguageProvider></body></html>;
}
