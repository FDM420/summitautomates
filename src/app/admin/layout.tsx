import type { Metadata, Viewport } from "next";

/**
 * Wraps every /admin route (the CRM and its login page) so the installable
 * "Summit CRM" app manifest is linked only here — the public marketing site
 * never offers to install the CRM.
 */
export const metadata: Metadata = {
  manifest: "/crm.webmanifest",
  applicationName: "Summit CRM",
  appleWebApp: { capable: true, title: "Summit CRM", statusBarStyle: "black" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0e17",
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
