import { ProfileView } from "@/components/dashboard/ProfileView";
import { getDashboardUser, getOnboarding } from "@/lib/data/dashboard";

export const metadata = { title: "My Profile" };

export default async function ProfilePage() {
  const [user, onboarding] = await Promise.all([getDashboardUser(), getOnboarding()]);
  return <ProfileView user={user} onboarding={onboarding} />;
}
