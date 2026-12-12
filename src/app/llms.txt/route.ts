import { industries } from "@/lib/industries";
import { insights } from "@/lib/insights";
import { servicePages } from "@/lib/service-pages";
import {
  areaServedCountries,
  brandName,
  businessPhoneDisplay,
  contactEmail,
  legalName,
  officeAddressDisplay,
  siteUrl,
} from "@/lib/site-content";

// /llms.txt — a plain-language summary of the business for AI assistants
// (https://llmstxt.org). Built from the same data as the pages, so it can't
// drift from the site. Facts only: everything here is stated on the site.
export const dynamic = "force-static";

export function GET() {
  const lines = [
    `# ${brandName}`,
    "",
    `> ${brandName} (${legalName}) is an AI automation company based in Islamabad, Pakistan.`,
    "> It designs, builds, and runs AI automation systems for customer communication (WhatsApp),",
    "> recruitment and HR, CRM and marketing, document verification, workforce operations,",
    "> AI voice agents, and custom software, for operations-heavy businesses.",
    "",
    "## Company",
    `- Legal name: ${legalName}`,
    `- Brand: ${brandName}`,
    `- Office: ${officeAddressDisplay}`,
    `- Phone / WhatsApp: ${businessPhoneDisplay}`,
    `- Email: ${contactEmail}`,
    `- Website: ${siteUrl}`,
    `- Countries served: ${areaServedCountries.join(", ")}`,
    "- Languages: English, Urdu",
    "",
    "## How engagements start",
    `- Free workflow automation audit: ${siteUrl}/free-automation-audit`,
    `- 30-minute discovery call (workflow mapping, what to automate first, rollout quote): ${siteUrl}/contact`,
    "",
    "## Services",
    ...servicePages.map((s) => `- [${s.cardTitle}](${siteUrl}/services/${s.slug}): ${s.metaDescription}`),
    "",
    "## Industries",
    ...industries.map((i) => `- [${i.name}](${siteUrl}/industries/${i.slug}): ${i.metaDescription}`),
    "",
    "## Insights",
    ...insights.map((p) => `- [${p.title}](${siteUrl}/insights/${p.slug}): ${p.excerpt}`),
    "",
    "## Key pages",
    `- About: ${siteUrl}/about`,
    `- All services: ${siteUrl}/services`,
    `- Industries: ${siteUrl}/industries`,
    `- Contact: ${siteUrl}/contact`,
    `- Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
