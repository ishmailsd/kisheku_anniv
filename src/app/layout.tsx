import type { Metadata } from "next";
import { Great_Vibes, Cormorant_Garamond, Lato } from "next/font/google";
import "./globals.css";
import { SITE_CONFIG } from "@/lib/constants";

const greatVibes = Great_Vibes({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-great-vibes",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  weight: ["300", "400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-cormorant",
  display: "swap",
});

const lato = Lato({
  weight: ["300", "400", "700"],
  subsets: ["latin"],
  variable: "--font-lato",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${SITE_CONFIG.couple.combinedName} — ${SITE_CONFIG.event.anniversary}th Anniversary Celebration`,
  description: `You are cordially invited to celebrate ${SITE_CONFIG.event.anniversary} beautiful years with ${SITE_CONFIG.couple.combinedName}. Join us on ${SITE_CONFIG.event.displayDate}.`,
  openGraph: {
    title: `${SITE_CONFIG.couple.combinedName} — Anniversary Celebration`,
    description: `Join us as we celebrate ${SITE_CONFIG.event.anniversary} years of love.`,
    type: "website",
    images: [
      {
        url: "/images/wedding_photos/8A2BC3D2-51DC-4E85-ACC7-E3363175EC05.JPG",
        width: 809,
        height: 1080,
        alt: "A beautiful memory together",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${greatVibes.variable} ${cormorant.variable} ${lato.variable}`}>
      <body className="antialiased">
        {/* Fixed sunset background — sits behind all content */}
        <div className="app-bg" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
