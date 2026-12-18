import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./pathwise.css";
import QueryProvider from "@/providers/QueryProvider";
import { AppToaster } from "@/components/common/AppToaster";
import { PwaProvider } from "@/components/common/PwaInstall";

export const metadata: Metadata = {
  title: "PathWise — Educational Pathway Guidance",
  description: "Sri Lankan University Course Guide & UGC Portal",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "PathWise", statusBarStyle: "default" },
  icons: { apple: [{ url: "/pwa/icon-180.png", sizes: "180x180", type: "image/png" }] },
};

export const viewport: Viewport = { themeColor: "#0D645B" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..800;1,9..40,400..800&family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&family=Outfit:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Noto+Sans+Tamil:wght@400;500;600;700&family=Noto+Sans+Sinhala:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A]">
        <PwaProvider>
          <QueryProvider>{children}</QueryProvider>
        </PwaProvider>
        <AppToaster />
      </body>
    </html>
  );
}
