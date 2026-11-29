import type { Metadata } from "next";
import Script from "next/script";
import { Atkinson_Hyperlegible_Next, Gochi_Hand } from "next/font/google";
import { asset, GA_ID, SITE } from "@/lib/base";
import "./globals.css";

const hand = Gochi_Hand({ weight: "400", subsets: ["latin"], variable: "--font-hand", display: "swap" });
const plain = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-plain", display: "swap" });

const TITLE = "Peek: meet the pup that lives in your Mac's notch";
const DESC =
  "A free, MIT-licensed macOS notch overlay for Claude Code. See every session, approve or deny from the notch, and jump to the right terminal.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  metadataBase: new URL("https://charandeepkapoor.com"),
  alternates: { canonical: SITE },
  icons: { icon: [{ url: asset("/peek-icon-64.png"), sizes: "64x64", type: "image/png" }], apple: asset("/peek-icon-256.png") },
  openGraph: {
    title: TITLE,
    description: DESC,
    url: SITE,
    siteName: "Peek",
    type: "website",
    images: [{ url: "https://charandeepkapoor.com/peek/peek-social.png", width: 1280, height: 640, alt: "Peek, a winking pup peeking over a ledge" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESC,
    images: ["https://charandeepkapoor.com/peek/peek-social.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${hand.variable} ${plain.variable}`}>
      <body>
        {children}
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="lazyOnload" />
        <Script id="gtag-init" strategy="lazyOnload">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
        </Script>
      </body>
    </html>
  );
}
