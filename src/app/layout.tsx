import type { Metadata } from "next";
import { IBM_Plex_Mono, Space_Grotesk } from "next/font/google";
import {
  areaServedCountries,
  brandName,
  businessPhone,
  contactEmail,
  defaultOgImage,
  googleMapsUrl,
  legalName,
  officeAddress,
  officeGeo,
  siteKeywords,
  siteUrl,
} from "@/lib/site-content";
import { FloatingContactButtons } from "@/components/shared/FloatingContactButtons";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AI Automation Company in Pakistan | Summit Automates",
  description:
    "Summit Automates builds AI automation for WhatsApp, CRM, recruitment, documents and daily operations, for businesses in Pakistan and the Gulf. Free audit.",
  applicationName: brandName,
  keywords: siteKeywords,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    title: "AI Automation Company in Pakistan | Summit Automates",
    description:
      "Practical AI automation for customer handling, lead management, recruitment, documents, operations, and dashboards.",
    siteName: brandName,
    locale: "en_US",
    images: [defaultOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Automation Company in Pakistan | Summit Automates",
    description:
      "AI automation for customer support, recruitment, lead management, operations, and business workflows.",
    images: [defaultOgImage.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${siteUrl}/#organization`,
  name: brandName,
  legalName,
  alternateName: ["Summit AI Automation Services", "Summit Systems Pvt Ltd"],
  url: siteUrl,
  logo: `${siteUrl}/summit-logo-gold.png`,
  image: `${siteUrl}/og-image.png`,
  description:
    "Summit Automates builds practical AI automation systems for customer communication (WhatsApp), recruitment and HR, CRM and marketing, document verification and security, workforce and operations, AI voice agents, and custom software.",
  email: contactEmail,
  telephone: businessPhone,
  priceRange: "$$",
  address: {
    "@type": "PostalAddress",
    ...officeAddress,
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: officeGeo.latitude,
    longitude: officeGeo.longitude,
  },
  hasMap: googleMapsUrl,
  sameAs: [googleMapsUrl],
  areaServed: areaServedCountries.map((name) => ({ "@type": "Country", name })),
  knowsAbout: [
    "AI automation",
    "Workflow automation",
    "Digital transformation",
    "Smart business systems",
    "CRM and ERP automation",
    "WhatsApp automation",
    "CRM and lead management",
    "Recruitment and HR automation",
    "Document verification and security",
    "Workforce and operations tracking",
    "AI voice agents",
    "Custom software development",
  ],
  contactPoint: {
    "@type": "ContactPoint",
    telephone: businessPhone,
    email: contactEmail,
    contactType: "customer service",
    availableLanguage: ["en", "ur"],
  },
};

const websiteStructuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${siteUrl}/#website`,
  name: brandName,
  alternateName: "Summit AI Automation Services",
  url: siteUrl,
  description:
    "AI automation, workflow automation, digital transformation, custom software, and smart systems for business operations.",
  publisher: { "@id": `${siteUrl}/#organization` },
  inLanguage: "en",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html data-theme="dark" lang="en" suppressHydrationWarning>
      <head>
        {/* Apply the saved theme before first paint to avoid a flash.
            Default theme is set here and in the <html data-theme> above. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('summit.theme');if(t!=='light'&&t!=='dark'){t='dark';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();",
          }}
        />
        <script
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
          type="application/ld+json"
        />
        <script
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteStructuredData) }}
          type="application/ld+json"
        />
      </head>
      <body
        className={`${spaceGrotesk.variable} ${ibmPlexMono.variable} font-[family:var(--font-display)] antialiased`}
      >
        {children}
        <FloatingContactButtons />
      </body>
    </html>
  );
}
