/** Site navigation. Every href here points to a real page or section. */

export interface NavLink {
  label: string;
  href: string;
}

export const navLinks: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Templates", href: "/templates" },
  { label: "AI Resume Builder", href: "/builder" },
  { label: "Features", href: "/features" },
  { label: "Pricing", href: "/pricing" },
];

export const authLinks = {
  login: { label: "Login", href: "/login" },
  register: { label: "Get Started Free", href: "/register" },
} as const;

export interface FooterGroup {
  title: string;
  links: NavLink[];
}

export const footerGroups: FooterGroup[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/features" },
      { label: "Templates", href: "/templates" },
      { label: "Pricing", href: "/pricing" },
      { label: "Resume Editor", href: "/builder" },
      { label: "Design System", href: "/design-system" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms and Conditions", href: "/terms" },
      { label: "Refund Policy", href: "/refunds" },
      { label: "Cookie Policy", href: "/cookies" },
    ],
  },
];

/** Every public route — used by sitemap.ts and by the link checker. */
export const publicRoutes = [
  "/",
  "/templates",
  "/builder",
  "/features",
  "/pricing",
  "/login",
  "/register",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/refunds",
  "/cookies",
  "/design-system",
  "/forgot-password",
  "/verify-email",
] as const;

/** Private routes (need sign-in). Listed for documentation and tests. */
export const privateRoutes = [
  "/onboarding",
  "/dashboard",
  "/dashboard/resumes",
  "/dashboard/templates",
  "/dashboard/ai-generator",
  "/dashboard/cover-letters",
  "/dashboard/ats-analyzer",
  "/dashboard/settings",
  "/dashboard/profile",
  "/dashboard/help",
] as const;
