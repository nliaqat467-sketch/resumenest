import Link from "next/link";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { PageTitle } from "@/components/admin/ui";
import { aiConfig } from "@/lib/ai/config";
import { paymentsStatus } from "@/lib/payments/config";
import { readinessChecks } from "@/lib/ops/readiness";
import { ReadinessPanel } from "@/components/admin/ReadinessPanel";
import { requireAdmin } from "@/lib/admin/auth";
import { getSettings } from "@/lib/admin/data";
import { hasRole } from "@/types/admin";

export const metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const admin = await requireAdmin("support");
  const settings = await getSettings();
  if (!settings) throw new Error("Settings row missing — apply the latest migration.");
  const ai = aiConfig();
  return (
    <>
      <PageTitle
        title="Platform Settings"
        description="Branding, maintenance, site-wide notifications and AI. Pricing and usage limits live in Subscriptions."
        actions={
          <Link href="/admin/subscriptions" className="text-sm font-semibold text-violet-300 underline">
            Edit plans & pricing
          </Link>
        }
      />
      {hasRole(admin.role, "super_admin") ? (
        <div className="mb-6">
          <ReadinessPanel checks={readinessChecks()} />
        </div>
      ) : null}
      <SettingsForm settings={settings} canEdit={hasRole(admin.role, "super_admin")} aiProvider={ai.configured ? `${ai.provider} (${ai.model})` : null} payments={paymentsStatus()} />
    </>
  );
}
