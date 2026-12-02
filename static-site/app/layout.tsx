import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tiktok Market — Marketplace Preview",
  description: "Explore a sample of the Tiktok Market reseller marketplace catalog.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
