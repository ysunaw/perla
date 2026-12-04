import type { Metadata } from "next";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "PERLA — Travel Journal & Pearl Maps",
  description:
    "Cute handwritten-journal AI travel planner. Organize trips inside your Travel folder, shuck spots into Pearls, weave routes with timely exhibitions, and sync online.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Fraunces:ital,opsz,SOFT,wght@0,9..144,50..100,400..600;1,9..144,50..100,400..600&family=Gaegu:wght@400;700&family=Nunito:wght@400;500;600;700;800&family=Shantell+Sans:ital,wght@0,500;0,600;0,700;1,500;1,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans bg-paper text-plum antialiased selection:bg-lilac-200 selection:text-plum">
        {children}
      </body>
    </html>
  );
}
