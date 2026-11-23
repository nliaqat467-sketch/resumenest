"use client";

import { AnimatePresence, motion } from "framer-motion";
import { TriangleAlert } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "default";
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
  /** Disables the confirm button while the action runs. */
  busy?: boolean;
}

/** Accessible confirmation dialog used before destructive or important actions. */
export function ConfirmDialog({ open, title, description, confirmLabel = "Confirm", tone = "danger", onConfirm, onClose, children, busy = false }: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center p-3 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" tabIndex={-1} aria-label="Close dialog" onClick={onClose} className="absolute inset-0 cursor-default bg-night/60 backdrop-blur-sm" />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            className="relative w-full max-w-md rounded-4xl bg-white p-6 shadow-2xl"
          >
            {tone === "danger" ? (
              <span className="flex size-12 items-center justify-center rounded-2xl bg-red-50 text-danger">
                <TriangleAlert className="size-6" aria-hidden="true" />
              </span>
            ) : null}
            <h2 id="confirm-title" className="type-h3 mt-4 text-ink">
              {title}
            </h2>
            <div className="mt-2 text-sm leading-relaxed text-ink-soft">{description}</div>
            {children}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button ref={cancelRef} type="button" onClick={onClose} className="min-h-11 rounded-full px-5 text-sm font-semibold text-ink ring-1 ring-ink/15 hover:bg-ink/5">
                Cancel
              </button>
              {tone === "danger" ? (
                <button type="button" onClick={onConfirm} disabled={busy} className="min-h-11 rounded-full bg-danger disabled:opacity-60 px-5 text-sm font-semibold text-white hover:bg-red-600">
                  {confirmLabel}
                </button>
              ) : (
                <Button onClick={onConfirm} disabled={busy}>
                  {confirmLabel}
                </Button>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
