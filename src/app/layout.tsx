import type { Metadata } from "next";
import { Instrument_Serif, Inter } from "next/font/google";
import { CartProvider } from "@/components/cart/CartProvider";
import { CatalogProvider } from "@/components/CatalogProvider";
import { getCatalog } from "@/server/catalog";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { SmoothScroll } from "@/components/SmoothScroll";
import { site } from "@/lib/site";
import "./globals.css";

const serif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin", "latin-ext"],
  weight: "400",
  style: ["normal", "italic"],
});

const sans = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "KŌ — Ceremonial Matcha · Full-stack demo store",
    template: "%s · KŌ Matcha",
  },
  description: site.description,
  authors: [{ name: site.author, url: site.repoUrl }],
  creator: site.author,
  openGraph: { siteName: "KŌ Matcha", type: "website", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const catalog = await getCatalog();
  return (
    <html lang="en-IN"className={`${serif.variable} ${sans.variable} antialiased`}>
      <body className="flex min-h-full flex-col">
        <CatalogProvider catalog={catalog}>
        <CartProvider>
          <SmoothScroll>
            <Nav />
            <main className="flex-1">{children}</main>
            <Footer />
          </SmoothScroll>
          <CartDrawer />
        </CartProvider>
        </CatalogProvider>
      </body>
    </html>
  );
}
