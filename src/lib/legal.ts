import "server-only";
import { brand } from "@/config/brand";
import { getPlatformSettings } from "@/lib/platform/load";

/** Business details shown on legal pages — edited in Admin → Settings (Branding, Payments & invoices). */
export async function legalInfo() {
  const s = await getPlatformSettings();
  const app = s?.app_name ?? brand.name;
  return {
    app,
    business: s?.business_name || app,
    address: s?.business_address ?? "",
    email: s?.support_email ?? brand.supportEmail,
    updated: "22 November 2026",
    placeholderEmail: /example\.com$/i.test(s?.support_email ?? brand.supportEmail),
  };
}
