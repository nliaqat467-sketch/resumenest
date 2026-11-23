import type { Metadata } from "next";
import { Wrench } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { brand } from "@/config/brand";
import { getPlatformSettings } from "@/lib/platform/load";

export const metadata: Metadata = { title: "Maintenance", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Shown to everyone except admins while maintenance mode is on (Admin → Settings). */
export default async function MaintenancePage() {
  const settings = await getPlatformSettings();
  return (
    <Container className="flex min-h-screen flex-col items-center justify-center py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl bg-brand-gradient text-white shadow-glow">
        <Wrench className="size-8" aria-hidden="true" />
      </span>
      <h1 className="type-h2 mt-6 text-ink">{brand.name} will be back soon</h1>
      <p className="mt-3 max-w-md text-ink-soft">{settings?.maintenance_message ?? "We are making some improvements. Please check back soon."}</p>
      <p className="mt-6 text-sm text-ink-soft">
        Questions?{" "}
        <a href={`mailto:${brand.supportEmail}`} className="font-semibold text-brand-purple underline">
          {brand.supportEmail}
        </a>
      </p>
    </Container>
  );
}
