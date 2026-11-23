/**
 * BRAND CONFIGURATION
 * ---------------------------------------------------------------------
 * "ResumeNest" is the brand name. To rename it later, change the values below
 * and the whole website updates (navbar, footer, metadata, auth pages).
 *
 * - Colors and fonts live in `src/app/globals.css` (the @theme block).
 * - To use an image logo, put a file in /public and set `logo.imageSrc`
 *   (for example "/logo.svg"). Leave it as null to use the built-in mark.
 */

export type SocialPlatform = "x" | "linkedin" | "instagram" | "youtube";

export interface SocialLink {
  platform: SocialPlatform;
  label: string;
  href: string;
}

export const brand: {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  supportEmail: string;
  logo: { imageSrc: string | null };
  socials: SocialLink[];
} = {
  name: "ResumeNest",
  shortName: "ResumeNest",
  tagline: "AI-powered resumes that open doors",
  description:
    "Create stunning, professional and ATS-friendly resumes with the power of AI. Choose beautiful templates, customize every detail and make your next career move with confidence.",
  supportEmail: "support@example.com",
  logo: {
    /** Path to an image in /public. null = use the built-in gradient mark. */
    imageSrc: null as string | null,
  },
  /** Placeholder social links. Replace with your real profiles. */
  socials: [
    { platform: "x", label: "X (Twitter)", href: "https://x.com" },
    { platform: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com" },
    { platform: "instagram", label: "Instagram", href: "https://www.instagram.com" },
    { platform: "youtube", label: "YouTube", href: "https://www.youtube.com" },
  ],
};

/** Apply the branding saved in Admin → Settings (server and browser). */
export function setBranding(settings: { app_name: string; short_name: string; tagline: string; support_email: string; logo_url: string | null }) {
  brand.name = settings.app_name;
  brand.shortName = settings.short_name;
  brand.tagline = settings.tagline;
  brand.supportEmail = settings.support_email;
  brand.logo.imageSrc = settings.logo_url;
}
