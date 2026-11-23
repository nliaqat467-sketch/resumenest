"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CircleCheck, CircleAlert, Info, X } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { FLASH_COOKIE, type FlashMessage } from "@/lib/flash-shared";
import { cn } from "@/lib/utils";

/* ---------------- tiny global toast store ---------------- */

interface Toast extends FlashMessage {
  id: number;
}

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function push(type: Toast["type"], message: string) {
  const id = nextId++;
  toasts = [...toasts.slice(-3), { id, type, message }];
  emit();
  window.setTimeout(() => dismiss(id), type === "error" ? 7000 : 4500);
}

function dismiss(id: number) {
  toasts = toasts.filter((item) => item.id !== id);
  emit();
}

/** Call from any client component: toast.success("Saved"). */
export const toast = {
  success: (message: string) => push("success", message),
  error: (message: string) => push("error", message),
  info: (message: string) => push("info", message),
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/* ---------------- UI ---------------- */

const styles = {
  success: { icon: CircleCheck, className: "text-success" },
  error: { icon: CircleAlert, className: "text-danger" },
  info: { icon: Info, className: "text-brand-purple" },
};

/** Mounted once in the root layout. Also shows "flash" messages set by the server before a redirect. */
export function Toaster() {
  const items = useSyncExternalStore(subscribe, () => toasts, () => toasts);

  useEffect(() => {
    const match = document.cookie.split("; ").find((part) => part.startsWith(`${FLASH_COOKIE}=`));
    if (!match) return;
    document.cookie = `${FLASH_COOKIE}=; Max-Age=0; path=/`;
    try {
      const flash = JSON.parse(decodeURIComponent(match.slice(FLASH_COOKIE.length + 1))) as FlashMessage;
      if (flash?.message) push(flash.type ?? "info", String(flash.message).slice(0, 200));
    } catch {
      // ignore malformed cookie
    }
  }, []);

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-auto sm:left-auto sm:right-0 sm:top-0 sm:items-end sm:pt-6"
    >
      <AnimatePresence initial={false}>
        {items.map((item) => {
          const { icon: Icon, className } = styles[item.type];
          return (
            <motion.div
              key={item.id}
              role={item.type === "error" ? "alert" : "status"}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl bg-white p-4 shadow-lift ring-1 ring-ink/8"
            >
              <Icon className={cn("mt-0.5 size-5 shrink-0", className)} aria-hidden="true" />
              <p className="flex-1 text-sm font-medium text-ink">{item.message}</p>
              <button type="button" onClick={() => dismiss(item.id)} aria-label="Dismiss notification" className="-m-1 flex size-8 items-center justify-center rounded-full text-ink-soft hover:bg-ink/5">
                <X className="size-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
