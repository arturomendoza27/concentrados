import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "AgroInsumos ERP - Sistema de Gestion",
    template: "%s | AgroInsumos",
  },
  description: "Sistema ERP/POS para gestion de tienda de insumos agricolas. Control de inventario, ventas, compras y reportes.",
  keywords: [
    "ERP",
    "POS",
    "insumos agricolas",
    "gestion de inventario",
    "punto de venta",
    "agricultura",
    "software agricola",
  ],
  authors: [{ name: "AgroInsumos Team" }],
  icons: {
    icon: "/logo.svg",
    apple: "/logo.svg",
  },
  manifest: "/manifest.json",
  openGraph: {
    title: "AgroInsumos ERP",
    description: "Sistema de gestion para tienda de insumos agricolas",
    type: "website",
    locale: "es_ES",
  },
  twitter: {
    card: "summary",
    title: "AgroInsumos ERP",
    description: "Sistema de gestion para tienda de insumos agricolas",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
