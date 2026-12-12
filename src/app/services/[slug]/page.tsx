import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServicePageEntry } from "@/components/service-page-entry";
import { servicePageMap, servicePages } from "@/lib/service-pages";
import { brandName, defaultOgImage, siteUrl } from "@/lib/site-content";

type ServicePageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return servicePages.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: ServicePageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = servicePageMap[slug];

  if (!service) {
    return {};
  }

  // Short, unique titles (~60 chars) so Google shows them in full. The longer
  // seoTitle stays available as the descriptive social-share title.
  const title = `${service.metaTitle ?? service.cardTitle} | ${brandName}`;

  return {
    title,
    description: service.metaDescription,
    keywords: service.keywords,
    alternates: {
      canonical: `/services/${service.slug}`,
    },
    openGraph: {
      title: service.seoTitle,
      description: service.metaDescription,
      url: `${siteUrl}/services/${service.slug}`,
      type: "website",
      siteName: brandName,
      images: [defaultOgImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: service.metaDescription,
    },
  };
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params;
  const service = servicePageMap[slug];

  if (!service) {
    notFound();
  }

  const relatedServices = service.relatedSlugs.map((relatedSlug) => servicePageMap[relatedSlug]).filter(Boolean);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: service.cardTitle,
        serviceType: service.cardTitle,
        description: service.metaDescription,
        // Reference the single site-wide business entity (root layout) instead
        // of redefining it — keeps name, legal name, and areaServed consistent.
        provider: { "@id": `${siteUrl}/#organization` },
        url: `${siteUrl}/services/${service.slug}`,
      },
      {
        "@type": "FAQPage",
        mainEntity: service.faqs.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Services", item: `${siteUrl}/services` },
          {
            "@type": "ListItem",
            position: 3,
            name: service.cardTitle,
            item: `${siteUrl}/services/${service.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData),
        }}
        type="application/ld+json"
      />
      <ServicePageEntry relatedServices={relatedServices} service={service} />
    </>
  );
}