import {
  Bookmark,
  CircleHelp,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  ScanSearch,
  Settings,
  Wand2,
  type LucideIcon,
  CreditCard,
} from "lucide-react";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Shows a "Soon" tag: the page exists and explains what's coming. */
  soon?: boolean;
  /** Match exactly (for /dashboard) instead of by prefix. */
  exact?: boolean;
}

export const dashboardNav: { title: string; items: DashboardNavItem[] }[] = [
  {
    title: "Workspace",
    items: [
      { label: "Overview", href: "/dashboard", icon: LayoutDashboard, exact: true },
      { label: "Create New CV", href: "/builder", icon: FilePlus2 },
      { label: "My CVs", href: "/dashboard/resumes", icon: FileText },
      { label: "Resume Templates", href: "/dashboard/templates", icon: LayoutTemplate, exact: true },
      { label: "Saved Templates", href: "/dashboard/templates?view=saved", icon: Bookmark },
    ],
  },
  {
    title: "AI tools",
    items: [
      { label: "AI Resume Generator", href: "/dashboard/ai-generator", icon: Wand2 },
      { label: "Cover Letters", href: "/dashboard/cover-letters", icon: Mail },
      { label: "ATS Analyzer", href: "/dashboard/ats-analyzer", icon: ScanSearch },
    ],
  },
  {
    title: "Account",
    items: [
      { label: "Billing & Plan", href: "/dashboard/billing", icon: CreditCard },
      { label: "Account Settings", href: "/dashboard/settings", icon: Settings },
      { label: "Help & Support", href: "/dashboard/help", icon: CircleHelp },
    ],
  },
];

export const planLabels = { free: "Free", premium: "Premium", pro: "Pro" } as const;
