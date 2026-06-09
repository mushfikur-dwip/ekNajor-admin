import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ekNojor Admin",
  description: "AI-assisted news publishing admin for ekNojor"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn">
      <body>{children}</body>
    </html>
  );
}
