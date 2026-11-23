import { SettingsView } from "@/components/dashboard/SettingsView";
import { getDashboardUser, getPreferences } from "@/lib/data/dashboard";

export const metadata = { title: "Account Settings" };

export default async function SettingsPage() {
  const [user, preferences] = await Promise.all([getDashboardUser(), getPreferences()]);
  return <SettingsView user={user} preferences={preferences} />;
}
