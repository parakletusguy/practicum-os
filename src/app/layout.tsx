import type { Metadata, Viewport } from "next";
import { DemoPersonaBar } from "@/components/layout/DemoPersonaBar";
import { isDemoMode } from "@/lib/runtime-mode";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "PracticumOS | Practicum coordination workspace",
  description:
    "A workspace for coordinating student placements, fieldwork review, supervision, and assessment.",
  keywords: [
    "practicum management software",
    "field education workspace",
    "clinical placement management platform",
    "social work field education software",
    "cswe epas field tracking software",
    "dual supervision practicum platform",
    "fieldwork review",
    "community care gateway",
  ],
  authors: [{ name: "PracticumOS" }],
  icons: {
    icon: { url: "/brand/meeting-point-32.png", sizes: "32x32", type: "image/png" },
    apple: "/brand/meeting-point-180.png",
  },
  openGraph: {
    title: "PracticumOS — Practicum coordination workspace",
    description:
      "Coordinate placements, fieldwork review, supervision, and assessment from a shared workspace.",
    url: siteUrl,
    siteName: "PracticumOS",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PracticumOS — Practicum coordination workspace",
    description:
      "A workspace for field education and practicum coordination.",
  },
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#11244b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full antialiased font-sans selection:bg-brand-500 selection:text-white flex flex-col">
        {isDemoMode() && <DemoPersonaBar />}
        <div className="flex-1 flex flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
