import type { Metadata, Viewport } from "next";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { AuthProvider } from "@/hooks/useAuth";
import { HandwrittenFontProvider } from "@/hooks/useHandwrittenFont";
import { PwaRegistrar } from "@/components/PwaInstallPrompt";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const HANDWRITTEN_FONT_INIT_SCRIPT = `(function(){try{var k="perla:v2:handwritten-font";var v=localStorage.getItem(k);var ok={"over-the-rainbow":1,"reenie-beanie":1,"dawning-of-a-new-day":1,"cedarville-cursive":1,"homemade-apple":1};document.documentElement.dataset.perlaFont=(v&&ok[v])?v:"over-the-rainbow";}catch(e){document.documentElement.dataset.perlaFont="over-the-rainbow";}})();`;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#7251FF",
};

export const metadata: Metadata = {
  title: "perla — travel planning journal",
  description:
    "The last travel planning app you'll ever need. Keep trips, saved links, hotel pins, and smart day-by-day routes in one effortless travel journal.",
  manifest: `${basePath}/manifest.json`,
  icons: {
    icon: [
      { url: `${basePath}/icon.svg`, type: "image/svg+xml" },
      { url: `${basePath}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { url: `${basePath}/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: `${basePath}/apple-touch-icon.png`,
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "perla",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-perla-font="over-the-rainbow"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: HANDWRITTEN_FONT_INIT_SCRIPT }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cedarville+Cursive&family=Courier+Prime:ital,wght@0,400;0,700;1,400&family=DM+Mono:wght@400;500&family=Dawning+of+a+New+Day&family=Homemade+Apple&family=Instrument+Serif:ital@0;1&family=Over+the+Rainbow&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Reenie+Beanie&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans bg-paper text-plum antialiased selection:bg-lilac-200 selection:text-plum">
        <PwaRegistrar />
        <HandwrittenFontProvider>
          <AuthProvider>{children}</AuthProvider>
        </HandwrittenFontProvider>
      </body>
    </html>
  );
}
