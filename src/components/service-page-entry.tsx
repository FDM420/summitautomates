import type { ServicePageConfig } from "@/lib/service-pages";
import { ServiceLandingClient } from "./service-landing-client";

/**
 * Service page entry. Rendered on the server (SSR) so the service copy, FAQs,
 * and headings are in the initial HTML for search engines and AI crawlers;
 * the client component hydrates for animations and interactions.
 */
export function ServicePageEntry({
  service,
  relatedServices,
}: {
  service: ServicePageConfig;
  relatedServices: ServicePageConfig[];
}) {
  return <ServiceLandingClient relatedServices={relatedServices} service={service} />;
}
