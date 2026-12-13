import type { Metadata, Viewport } from "next";
import "./globals.css";

const title = "DomainScore — Domain Security Scorecard";
const description =
  "Audit a domain's TLS, HTTP headers, email authentication, and DNS resilience. Get a clear A–F grade with actionable fixes.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title,
  description,
  applicationName: "DomainScore",
  keywords: [
    "domain security",
    "security scorecard",
    "SPF",
    "DMARC",
    "DKIM",
    "DNSSEC",
    "HSTS",
    "security headers",
    "cybersecurity",
  ],
  authors: [{ name: "Sharat S Unnithan" }],
  creator: "Sharat S Unnithan",
  openGraph: {
    title,
    description,
    type: "website",
    siteName: "DomainScore",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#05080f",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
