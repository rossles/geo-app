import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GeoSpellen - Leer de wereld spelenderwijs",
  description: "Verzamel van geografische spelletjes: vlaggen en hoofdsteden raden.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  );
}
