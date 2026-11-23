import { createElement, forwardRef, Fragment, type ReactNode } from "react";

/** Minimal framer-motion stand-in: renders final states without animation. */
const MOTION_PROPS = [
  "initial",
  "animate",
  "exit",
  "whileInView",
  "whileHover",
  "whileTap",
  "viewport",
  "transition",
  "layout",
  "variants",
];

type AnyProps = Record<string, unknown> & { style?: Record<string, unknown> };

function makeComponent(tag: string) {
  return forwardRef<unknown, AnyProps>(function MotionStub(props, ref) {
    const finalState = (props.whileInView ?? props.animate) as Record<string, unknown> | undefined;
    const clean: AnyProps = {};
    for (const [key, value] of Object.entries(props)) {
      if (!MOTION_PROPS.includes(key)) clean[key] = value;
    }
    const style: Record<string, unknown> = { ...(props.style ?? {}) };
    if (finalState && typeof finalState === "object") {
      if (typeof finalState.width === "string") style.width = finalState.width;
      if (typeof finalState.pathLength === "number") {
        clean.pathLength = 1;
        clean.strokeDasharray = `${finalState.pathLength} 1`;
      }
    }
    clean.style = style;
    clean.ref = ref;
    return createElement(tag, clean);
  });
}

const cache: Record<string, ReturnType<typeof makeComponent>> = {};
export const motion = new Proxy(
  {},
  {
    get(_target, tag: string) {
      cache[tag] ??= makeComponent(tag);
      return cache[tag];
    },
  },
) as Record<string, ReturnType<typeof makeComponent>>;

export function AnimatePresence({ children }: { children?: ReactNode; initial?: boolean }) {
  return createElement(Fragment, null, children);
}

export function useReducedMotion() {
  return true;
}
