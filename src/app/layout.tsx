import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const sans = Inter({ variable: "--font-sans-app", subsets: ["latin"] });
const serif = Fraunces({ variable: "--font-serif-app", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Ánfora · Tus medidas corporales",
  description: "Registra tus medidas corporales y mira tu evolución en el tiempo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${sans.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
