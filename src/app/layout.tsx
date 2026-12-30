import type { Metadata, Viewport } from "next";
import configData from "@/data/restaurant.config.json";
import type { RestaurantConfig } from "@/types/restaurant";
import { buildRestaurantJsonLd } from "@/lib/schema";
import "./globals.css";

const config = configData as RestaurantConfig;

export const metadata: Metadata = {
  title: config.brand.seoTitle,
  description: config.brand.seoDescription,
  openGraph: {
    title: config.brand.seoTitle,
    description: config.brand.seoDescription,
    locale: "es_CO",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: config.theme.paper,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = buildRestaurantJsonLd(config);

  const themeStyle = {
    "--paper": config.theme.paper,
    "--parchment": config.theme.parchment,
    "--linen": config.theme.linen,
    "--surface-card": config.theme.surfaceCard,
    "--ink": config.theme.ink,
    "--ink-muted": config.theme.inkMuted,
    "--olive": config.theme.olive,
    "--olive-deep": config.theme.oliveDeep,
    "--terracotta": config.theme.terracotta,
    "--brass": config.theme.brass,
    "--hairline": config.theme.hairline,
    "--font-serif": '"Cormorant Garamond", "Iowan Old Style", Georgia, serif',
    "--font-sans": '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  } as React.CSSProperties;

  return (
    <html lang="es-CO" style={themeStyle}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* Falso positivo: la regla es del Pages Router; este layout raíz cubre todas las páginas. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <a href="#contenido-principal" className="skip-link">
          Ir al contenido principal
        </a>
        {children}
      </body>
    </html>
  );
}
