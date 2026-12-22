import type { Metadata, Viewport } from "next";
import { Silkscreen } from "next/font/google";
import { VisitPing } from "@/components/VisitPing";
import "./globals.css";

const pixel = Silkscreen({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-pixel", display: "swap" });

const SITE = process.env.PUBLIC_URL ?? "https://deep-bag.onrender.com";
const DESCRIPTION = "Everyone thinks they know ball. Prove it. Name NBA players to pass the ball, dig for deep cuts, don't get caught. Live trivia for 2 to 8 friends.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Deep Bag: Live NBA Trivia Pickup",
  description: DESCRIPTION,
  applicationName: "Deep Bag",
  openGraph: {
    type: "website",
    siteName: "Deep Bag",
    title: "Deep Bag: Live NBA Trivia Pickup",
    description: DESCRIPTION,
    url: "/",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Deep Bag: pixel-art pickup basketball trivia" }],
  },
  twitter: { card: "summary_large_image", title: "Deep Bag: Live NBA Trivia Pickup", description: DESCRIPTION, images: ["/og.png"] },
  icons: { icon: "/icon.svg", apple: "/apple-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#15112a",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={pixel.variable}>
      <body>{children}<VisitPing /></body>
    </html>
  );
}
