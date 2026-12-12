export type PlainLanguageSolution = {
  title: string;
  description: string;
  tags: string[];
};

export type FAQItem = {
  question: string;
  answer: string;
};

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://summitautomates.com";

export const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "admin@summitautomates.com";

// WhatsApp contact number in international format (country code, digits only —
// no "+", spaces, or dashes) as required by wa.me links.
export const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "46727676973";

// Dedicated WhatsApp Cloud API number — the automated "live agent". Messages
// sent here are answered by the webhook (src/app/api/whatsapp/webhook) once the
// number is registered in Meta. Override with NEXT_PUBLIC_LIVE_AGENT_NUMBER.
export const liveAgentNumber =
  process.env.NEXT_PUBLIC_LIVE_AGENT_NUMBER ?? "923431111003";

// Direct Google review link for the Summit Systems Pvt Ltd Business Profile
// (the active listing — I-8 Markaz, 5★). Opens Google's "write a review"
// dialog directly. The placeid is the real Place ID (ChIJ…) fetched from the
// Places API on 2026-09-05 — the hex CID pair used before 404s here.
export const googleReviewUrl =
  process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ??
  "https://search.google.com/local/writereview?placeid=ChIJhV-jccyV3zgR6NAEozCLDlU";

// ── Business facts (NAP) ────────────────────────────────────────────────────
// Single source for page titles, schema.org data, the footer, and llms.txt.
// Search engines and AI assistants cross-check these against the Google
// Business Profile — keep them identical to it, character for character.
export const brandName = "Summit Automates";
export const legalName = "Summit Systems (Private) Limited";
// Name exactly as it appears on the Google Business Profile — used in the
// visible NAP block so the site matches the listing character for character.
export const listingName = "Summit Systems Pvt Ltd";

// Official business phone (E.164). Deliberately separate from whatsappNumber so
// changing the WhatsApp button never silently changes the business's listed phone.
export const businessPhone = "+46727676973";
export const businessPhoneDisplay = "+46 72 767 6973";

// Office — matches the active Google Business Profile ("Summit Systems Pvt Ltd").
export const officeAddress = {
  streetAddress: "House 55, Street 96, I-8/4",
  addressLocality: "Islamabad",
  addressRegion: "Islamabad Capital Territory",
  postalCode: "44000",
  addressCountry: "PK",
};
export const officeAddressDisplay = "House 55, Street 96, I-8/4, Islamabad, 44000, Pakistan";
export const officeGeo = { latitude: 33.660065, longitude: 73.075691 };
export const googleMapsUrl = "https://www.google.com/maps?cid=6128989183907516648";

export const areaServedCountries = [
  "Pakistan",
  "United Arab Emirates",
  "Saudi Arabia",
  "Qatar",
  "Oman",
  "Kuwait",
  "Bahrain",
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
];

// Default social preview image. Pages that define their own `openGraph` block
// must include this explicitly — Next.js drops the root image otherwise.
export const defaultOgImage = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "Summit Automates — AI automation for business operations",
};

export const siteKeywords = [
  "AI automation services",
  "business automation services",
  "workflow automation company",
  "WhatsApp automation services",
  "AI customer support automation",
  "CRM automation systems",
  "AI voice agent solutions",
  "recruitment automation software",
  "document verification automation",
  "lead management automation",
  "enterprise AI automation",
  "industrial AI automation",
  "custom AI software development",
];

export const plainLanguageSolutions: PlainLanguageSolution[] = [
  {
    title: "Answer customer messages faster",
    description:
      "If your team keeps answering the same questions on WhatsApp or chat, we can build a system that replies instantly, sorts serious inquiries, and sends difficult cases to the right person.",
    tags: ["WhatsApp automation", "AI customer support", "lead qualification"],
  },
  {
    title: "Stop losing leads and follow-ups",
    description:
      "We can automate lead capture, reminders, assignment, and follow-up so potential customers do not get forgotten when your team gets busy.",
    tags: ["Lead management", "CRM automation", "sales follow-up"],
  },
  {
    title: "Reduce hiring and document workload",
    description:
      "We can help screen CVs, organize candidate records, check documents, and move the right people forward without endless manual sorting.",
    tags: ["Recruitment automation", "document verification", "HR workflows"],
  },
  {
    title: "See operations clearly in one place",
    description:
      "Instead of chasing updates from different teams, you get dashboards, reports, and alerts that show what is happening across support, hiring, sales, and operations.",
    tags: ["Operational dashboards", "business reporting", "workflow visibility"],
  },
];

export const faqItems: FAQItem[] = [
  {
    question: "What is AI automation in simple words?",
    answer:
      "AI automation means software handles repeated work for you. It can reply to common questions, move data between systems, sort leads, screen documents, and show reports so your staff spends less time on manual tasks.",
  },
  {
    question: "Do I need technical knowledge to use these systems?",
    answer:
      "No. Most business owners only need to explain the daily problem in plain words. Summit translates that into a workflow, builds the system, and keeps the experience simple for your staff.",
  },
  {
    question: "Will AI replace my staff?",
    answer:
      "Usually no. The goal is to remove repeated work, not remove people. Your team can focus on important calls, approvals, sales conversations, and customer issues while the system handles the routine steps.",
  },
  {
    question: "What kinds of businesses can use these automation services?",
    answer:
      "Any business with repeated messages, paperwork, lead follow-up, hiring tasks, reporting, or internal approvals can benefit. That includes recruitment, immigration, tourism, operations, real estate, support teams, and industrial firms.",
  },
  {
    question: "Can one system handle WhatsApp, leads, calls, and dashboards together?",
    answer:
      "Yes. Summit builds connected systems, so customer messages, AI replies, lead routing, call summaries, documents, and reporting can work together instead of sitting in separate tools.",
  },
  {
    question: "Do you only build chatbots?",
    answer:
      "No. Chatbots are only one small part. Summit also builds CRM workflows, voice agents, recruitment systems, verification flows, dashboards, portals, and full custom business software.",
  },
];