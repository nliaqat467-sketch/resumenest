import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, Inter, Lora, Montserrat, Playfair_Display, Poppins, Sora, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { AnnouncementBar } from "@/components/platform/AnnouncementBar";
import { RuntimeSync } from "@/components/platform/RuntimeSync";
import { Toaster } from "@/components/ui/Toaster";
import { ensureRuntime } from "@/lib/platform/load";
import { brand } from "@/config/brand";
import { publicEnv } from "@/lib/env";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap" });

// Resume template fonts (see src/config/fonts.ts). Not preloaded: the browser fetches each one only
// when a CV preview actually uses it, so marketing pages stay light on mobile.
const poppins = Poppins({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700", "800"], variable: "--nf-poppins", display: "swap", preload: false });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--nf-montserrat", display: "swap", preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], style: ["normal", "italic"], variable: "--nf-playfair", display: "swap", preload: false });
const lora = Lora({ subsets: ["latin"], style: ["normal", "italic"], variable: "--nf-lora", display: "swap", preload: false });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--nf-space", display: "swap", preload: false });
const dmSerif = DM_Serif_Display({ subsets: ["latin"], weight: "400", variable: "--nf-dmserif", display: "swap", preload: false });

const fontVariables = [inter, sora, poppins, montserrat, playfair, lora, spaceGrotesk, dmSerif]
  .map((font) => font.variable)
  .join(" ");

export async function generateMetadata(): Promise<Metadata> {
  await ensureRuntime(); // brand name may have been changed in Admin → Settings
  return {
    metadataBase: new URL(publicEnv.siteUrl),
    title: {
      default: `${brand.name} | AI Resume Builder`,
      template: `%s | ${brand.name}`,
    },
    description: brand.description,
    applicationName: brand.name,
    openGraph: {
      title: `${brand.name} | AI Resume Builder`,
      description: brand.description,
      siteName: brand.name,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${brand.name} | AI Resume Builder`,
      description: brand.description,
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#7c3aed",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const runtime = await ensureRuntime();
  return (
    <html lang="en" className={fontVariables}>
      <head>
        {/* Google Search Console ownership verification — keep permanently. Rendered statically so it is
            always inside <head> (async metadata is streamed and can land in <body>). */}
        <meta name="google-site-verification" content="X0lG53J1Cjf8gNZZLiK-yOBQMxkRW-zkEUXsrcI9Jdo" />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <RuntimeSync data={runtime} />
        {runtime?.settings ? <AnnouncementBar settings={runtime.settings} /> : null}
        {children}
        <Toaster />
      </body>
    </html>
  );
}
