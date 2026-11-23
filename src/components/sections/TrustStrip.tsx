import { Briefcase, Code2, GraduationCap, HeartPulse, Megaphone, Palette, PenTool, Calculator, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { fontPairingKeys } from "@/config/fonts";
import { resumeTemplates } from "@/config/templates";

const roles: { label: string; icon: LucideIcon }[] = [
  { label: "Software Engineers", icon: Code2 },
  { label: "Designers", icon: Palette },
  { label: "Students & Graduates", icon: GraduationCap },
  { label: "Marketing Pros", icon: Megaphone },
  { label: "Healthcare Staff", icon: HeartPulse },
  { label: "Accountants", icon: Calculator },
  { label: "Managers", icon: Briefcase },
  { label: "Writers", icon: PenTool },
];

/** Product facts (all true today) + a gentle marquee of the roles the templates fit. */
export function TrustStrip() {
  const stats = [
    { value: String(resumeTemplates.length), label: "CV templates" },
    { value: String(fontPairingKeys.length), label: "Font styles" },
    { value: "16+", label: "Color options" },
    { value: "A4", label: "Print-ready PDF" },
  ];

  return (
    <section aria-label="Highlights" className="relative border-y border-ink/5 bg-white py-10 sm:py-12">
      <Container>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-mist/70 px-4 py-4 text-center sm:py-5">
              <dt className="sr-only">{stat.label}</dt>
              <dd>
                <span className="block font-display text-2xl font-extrabold text-gradient sm:text-3xl">{stat.value}</span>
                <span className="mt-1 block text-xs font-medium text-ink-soft sm:text-sm">{stat.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </Container>

      <p className="type-eyebrow mt-9 text-center text-ink-soft/80">Designed for every career</p>
      <div className="relative mt-4 overflow-hidden mask-[linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <ul className="flex w-max animate-marquee gap-3 motion-reduce:animate-none">
          {[...roles, ...roles].map((role, index) => {
            const Icon = role.icon;
            return (
              <li
                key={`${role.label}-${index}`}
                aria-hidden={index >= roles.length ? true : undefined}
                className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-ink shadow-xs ring-1 ring-ink/8"
              >
                <Icon className="size-4 text-brand-purple" aria-hidden="true" />
                {role.label}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
