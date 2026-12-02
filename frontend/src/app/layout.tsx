import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Autodraft AI: Create Stunning Animations & Art Instantly",
  description: "Local Next.js + Express.js + JSON + Integrated MCP replica of Autodraft AI",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#1A1B1E] text-white antialiased min-h-screen">{children}</body>
    </html>
  );
}
