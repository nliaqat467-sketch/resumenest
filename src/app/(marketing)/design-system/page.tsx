import type { Metadata } from "next";
import { ArrowRight, FileText, Palette, ScanSearch, Sparkles, Target, Wand2 } from "lucide-react";
import type { ReactNode } from "react";
import { ThemePlayground } from "@/components/design-system/ThemePlayground";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { IconBadge } from "@/components/ui/IconBadge";
import { Skeleton, Spinner } from "@/components/ui/Spinner";

export const metadata: Metadata = {
  title: "Design System",
  description: "Colors, typography, buttons, cards, forms and themes used across ResumeNest.",
  robots: { index: false, follow: false },
};

const colors = [
  { name: "Deep Navy", token: "ink", hex: "#111827", className: "bg-ink" },
  { name: "Electric Purple", token: "brand-purple", hex: "#7C3AED", className: "bg-brand-purple" },
  { name: "Vibrant Blue", token: "brand-blue", hex: "#2563EB", className: "bg-brand-blue" },
  { name: "Soft Pink", token: "brand-pink", hex: "#EC4899", className: "bg-brand-pink" },
  { name: "Lavender", token: "mist", hex: "#F5F3FF", className: "bg-mist ring-1 ring-ink/10" },
  { name: "White", token: "white", hex: "#FFFFFF", className: "bg-white ring-1 ring-ink/10" },
  { name: "Dark Background", token: "night", hex: "#0B1020", className: "bg-night" },
];

const secondary = [
  { name: "Purple Dark", hex: "#6D28D9", className: "bg-brand-purple-dark" },
  { name: "Purple Light", hex: "#A78BFA", className: "bg-brand-purple-light" },
  { name: "Blue Light", hex: "#60A5FA", className: "bg-brand-blue-light" },
  { name: "Pink Light", hex: "#F9A8D4", className: "bg-brand-pink-light" },
  { name: "Success", hex: "#10B981", className: "bg-success" },
  { name: "Warning", hex: "#F59E0B", className: "bg-warning" },
  { name: "Danger", hex: "#EF4444", className: "bg-danger" },
];

const gradients = [
  { name: "Brand gradient", className: "bg-brand-gradient" },
  { name: "Animated gradient", className: "bg-brand-gradient-animated" },
  { name: "Aurora (dark)", className: "bg-aurora" },
  { name: "Mesh (light)", className: "bg-mesh-light bg-white ring-1 ring-ink/5" },
];

const type = [
  { label: "Display · type-display", className: "type-display", sample: "Opens doors" },
  { label: "H1 · type-h1", className: "type-h1", sample: "Page title" },
  { label: "H2 · type-h2", className: "type-h2", sample: "Section heading" },
  { label: "H3 · type-h3", className: "type-h3", sample: "Card heading" },
  { label: "Lead · type-lead", className: "type-lead text-ink-soft", sample: "Introductory paragraph text that sets the scene." },
  { label: "Body · type-body", className: "type-body text-ink-soft", sample: "Regular paragraph text for explanations and descriptions." },
  { label: "Caption · type-caption", className: "type-caption text-ink-soft", sample: "Small helper text and labels." },
  { label: "Eyebrow · type-eyebrow", className: "type-eyebrow text-brand-purple", sample: "Section label" },
];

const shadows = ["shadow-xs", "shadow-card", "shadow-lift", "shadow-glow"];

function Block({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="border-t border-ink/8 py-10 sm:py-14">
      <div className="mb-6">
        <h2 className="type-h3 text-ink">{title}</h2>
        {description ? <p className="type-body mt-1 text-ink-soft">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export default function DesignSystemPage() {
  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Palette className="size-4" aria-hidden="true" />
            Design System
          </>
        }
        title={
          <>
            The <span className="text-gradient">ResumeNest</span> Design System
          </>
        }
        description="Every color, type style and component used across the product. Change the tokens in globals.css and the whole site follows."
      />
      <Container className="max-w-6xl pb-20">
        <Block title="Primary colors" description="Brand palette. Use Tailwind classes such as bg-brand-purple or text-ink.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {colors.map((color) => (
              <div key={color.name}>
                <div className={`aspect-[4/3] rounded-2xl ${color.className}`} />
                <p className="mt-2 text-sm font-semibold text-ink">{color.name}</p>
                <p className="text-xs text-ink-soft">
                  {color.hex} · {color.token}
                </p>
              </div>
            ))}
          </div>
        </Block>

        <Block title="Secondary & status colors">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {secondary.map((color) => (
              <div key={color.name} className="flex items-center gap-3">
                <span className={`size-10 shrink-0 rounded-xl ${color.className}`} />
                <span>
                  <span className="block text-sm font-semibold text-ink">{color.name}</span>
                  <span className="block text-xs text-ink-soft">{color.hex}</span>
                </span>
              </div>
            ))}
          </div>
        </Block>

        <Block title="Gradients">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {gradients.map((gradient) => (
              <div key={gradient.name}>
                <div className={`h-24 rounded-3xl ${gradient.className}`} />
                <p className="mt-2 text-sm font-semibold text-ink">{gradient.name}</p>
              </div>
            ))}
          </div>
          <p className="type-h2 mt-6">
            <span className="text-gradient">Gradient text</span> · <span className="text-gradient-animated">Animated</span>
          </p>
        </Block>

        <Block title="Typography" description="Fluid sizes: they scale smoothly from phones to desktops. Headings use Sora, body uses Inter.">
          <div className="space-y-5">
            {type.map((item) => (
              <div key={item.label} className="grid gap-1 sm:grid-cols-[12rem_1fr] sm:items-baseline sm:gap-6">
                <p className="text-xs font-semibold text-ink-soft">{item.label}</p>
                <p className={`${item.className} ${item.className.includes("text-") ? "" : "text-ink"}`}>{item.sample}</p>
              </div>
            ))}
          </div>
        </Block>

        <Block title="Buttons" description="Variants, sizes and loading state. Minimum tap height is 40px, primary actions are 44–56px.">
          <div className="flex flex-wrap items-center gap-3">
            <Button>
              Primary <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="dark">Dark</Button>
            <Button variant="gradient-outline">Gradient outline</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button loading>Loading</Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <Button size="icon" variant="secondary" aria-label="Magic">
              <Wand2 className="size-5" aria-hidden="true" />
            </Button>
          </div>
          <div data-theme="dark" className="mt-4 flex flex-wrap gap-3 rounded-3xl bg-aurora p-5">
            <Button variant="white">White</Button>
            <Button variant="outline-light">Outline light</Button>
          </div>
        </Block>

        <Block title="Cards" description="Six surfaces. Interactive cards lift on hover.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(["elevated", "outline", "gradient", "glass", "muted", "dark"] as const).map((variant) => (
              <Card key={variant} variant={variant} interactive className={variant === "glass" ? "bg-mesh-light" : undefined}>
                <p className="type-eyebrow opacity-60">{variant}</p>
                <p className="mt-2 font-display text-lg font-bold">Card title</p>
                <p className="mt-1 text-sm opacity-70">Supporting text inside a {variant} card.</p>
              </Card>
            ))}
          </div>
        </Block>

        <Block title="Icons" description="Lucide icons at 2px stroke inside one of three badge styles.">
          <div className="flex flex-wrap items-center gap-3">
            <IconBadge icon={Sparkles} tone="purple" />
            <IconBadge icon={FileText} tone="blue" />
            <IconBadge icon={Target} tone="pink" />
            <IconBadge icon={ScanSearch} tone="navy" />
            <IconBadge icon={Sparkles} tone="purple" look="soft" />
            <IconBadge icon={FileText} tone="blue" look="soft" />
            <IconBadge icon={Target} tone="pink" look="outline" />
            <IconBadge icon={ScanSearch} tone="purple" look="outline" size="sm" />
          </div>
        </Block>

        <Block title="Badges & loading states">
          <div className="flex flex-wrap items-center gap-3">
            <Badge>Light</Badge>
            <Badge tone="solid">Solid</Badge>
            <Badge tone="success">Success</Badge>
            <Badge tone="warning">Warning</Badge>
            <span className="rounded-full bg-ink px-3 py-1.5">
              <Badge tone="dark">Dark</Badge>
            </span>
            <Spinner className="text-brand-purple" />
          </div>
          <div className="mt-5 grid max-w-md gap-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        </Block>

        <Block title="Shadows & radius">
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {shadows.map((shadow) => (
              <div key={shadow} className={`flex h-24 items-center justify-center rounded-3xl bg-white text-sm font-semibold text-ink ${shadow}`}>
                {shadow}
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-end gap-4">
            {["rounded-xl", "rounded-2xl", "rounded-3xl", "rounded-4xl", "rounded-full"].map((radius) => (
              <div key={radius} className="text-center">
                <div className={`size-16 bg-brand-gradient ${radius}`} />
                <p className="mt-1.5 text-xs text-ink-soft">{radius}</p>
              </div>
            ))}
          </div>
        </Block>

        <Block title="Spacing" description="4px base grid. Sections use the fluid section-y utility (72px on phones up to 120px on desktop).">
          <div className="flex flex-wrap items-end gap-3">
            {[1, 2, 3, 4, 6, 8, 12, 16].map((step) => (
              <div key={step} className="text-center">
                <div className="w-6 rounded bg-brand-purple/70" style={{ height: `${step * 4}px` }} />
                <p className="mt-1.5 text-xs text-ink-soft">{step * 4}px</p>
              </div>
            ))}
          </div>
        </Block>

        <Block title="Forms & themes" description='Inputs, selects, switches and checkboxes. Wrap any area in data-theme="dark" and the same components switch to dark colors.'>
          <ThemePlayground />
        </Block>
      </Container>
    </>
  );
}
