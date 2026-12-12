"use client";

import { usePathname } from "next/navigation";
import { WhatsAppButton } from "./WhatsAppButton";

/**
 * Public-site floating contact buttons. Hidden inside the CRM admin (/admin).
 * A single WhatsApp button links visitors straight to the team on WhatsApp.
 */
export function FloatingContactButtons() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  return <WhatsAppButton />;
}
