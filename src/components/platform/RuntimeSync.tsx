"use client";

import { applyRuntime, type RuntimeData } from "@/lib/platform/runtime";

/** Applies the live platform data in the browser before the rest of the page renders. */
export function RuntimeSync({ data }: { data: RuntimeData | null }) {
  applyRuntime(data);
  return null;
}
