
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MIRRORVERSE | City Intelligence Platform",
  description:
    "An interactive digital twin simulator for exploring city infrastructure, scenarios and intelligent operations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
