import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Helikoptervlucht - Vlieg boven Europa",
  description:
    "Bestuur een helikopter boven Europa en vlieg zo lang mogelijk van stad naar stad.",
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
