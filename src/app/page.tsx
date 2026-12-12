import { CommandCenterEntry } from "@/components/command-center-entry";
import { faqItems } from "@/lib/site-content";

// The business entity (ProfessionalService) is defined once, site-wide, in the
// root layout with @id /#organization. Don't redefine it here — a second entity
// with a different name/areaServed gives search and AI engines conflicting facts.
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "FAQPage",
      mainEntity: faqItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData),
        }}
        type="application/ld+json"
      />
      <CommandCenterEntry />
    </>
  );
}
