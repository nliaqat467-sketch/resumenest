"use client";

import { useCallback, useRef, useState } from "react";

const MAX_STEPS = 100;
/** Changes to the same field within this time count as one undo step (so typing a word isn't 10 steps). */
const MERGE_MS = 900;

interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

/** State with Undo / Redo. `key` groups quick repeated edits of the same thing into one step. */
export function useHistory<T>(initial: T | (() => T)) {
  const [history, setHistory] = useState<History<T>>(() => ({ past: [], present: typeof initial === "function" ? (initial as () => T)() : initial, future: [] }));
  const last = useRef<{ key?: string; at: number }>({ at: 0 });

  const set = useCallback((change: (current: T) => T, key?: string) => {
    setHistory((h) => {
      const next = change(h.present);
      if (next === h.present) return h;
      const now = Date.now();
      const merge = key !== undefined && key === last.current.key && now - last.current.at < MERGE_MS && h.past.length > 0;
      last.current = { key, at: now };
      return {
        past: merge ? h.past : [...h.past, h.present].slice(-MAX_STEPS),
        present: next,
        future: [],
      };
    });
  }, []);

  const undo = useCallback(() => {
    last.current = { at: 0 };
    setHistory((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h));
  }, []);

  const redo = useCallback(() => {
    last.current = { at: 0 };
    setHistory((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h));
  }, []);

  /** Replace everything (e.g. after loading the latest saved copy). Clears the undo history. */
  const reset = useCallback((value: T) => {
    last.current = { at: 0 };
    setHistory({ past: [], present: value, future: [] });
  }, []);

  return { value: history.present, set, undo, redo, reset, canUndo: history.past.length > 0, canRedo: history.future.length > 0 };
}
