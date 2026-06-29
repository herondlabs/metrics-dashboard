import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Herond — Browser Pulse",
  description: "Herond Browser product health (reach, habit, stability + in-browser Wallet)",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased text-base">
        {children}
      </body>
    </html>
  );
}
