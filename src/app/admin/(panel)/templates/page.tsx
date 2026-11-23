import { TemplatesManager } from "@/components/admin/TemplatesManager";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { getTemplatesAdmin } from "@/lib/admin/data";
import { hasRole } from "@/types/admin";

export const metadata = { title: "Templates" };

export default async function AdminTemplatesPage() {
  const admin = await requireAdmin("support");
  const data = await getTemplatesAdmin();
  return (
    <>
      <PageTitle title="Templates & Content" description="CV templates, their categories, and cover letter starting points." />
      <TemplatesManager {...data} canEdit={hasRole(admin.role, "admin")} />
    </>
  );
}
