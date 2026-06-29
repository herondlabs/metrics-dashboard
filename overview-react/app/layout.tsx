import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Nav } from "@/components/nav";

export const metadata: Metadata = {
  title: "Herond — Metrics",
  description: "Herond Browser product health, with the in-browser Wallet feature",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased text-base">
        <Nav />
        {children}
      </body>
    </html>
  );
}
