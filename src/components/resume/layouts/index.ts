import type { ReactNode } from "react";
import type { TemplateVariant } from "@/types/resume";
import { coreLayouts } from "./core";
import { extraLayouts } from "./extra";
import { specialistLayouts } from "./specialist";

/**
 * Layout registry: variant key → layout component.
 * Add new layout files here (e.g. ./healthcare.tsx) as the library grows.
 */
export const layoutRegistry: Record<TemplateVariant, () => ReactNode> = {
  ...coreLayouts,
  ...extraLayouts,
  ...specialistLayouts,
};
