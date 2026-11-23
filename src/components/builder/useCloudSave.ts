"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveResumeAction } from "@/app/dashboard/resumes/actions";
import type { ResumeDocument } from "@/lib/resume/document";

export type CloudStatus = "saved" | "unsaved" | "saving" | "offline" | "error" | "conflict" | "gone";

const DEBOUNCE_MS = 1200;
const RETRY_MS = [3000, 8000, 20000];

interface Options {
  id: string;
  version: number;
  updatedAt: string;
  title: string;
  doc: ResumeDocument;
}

/**
 * Autosaves the CV to the account shortly after each change.
 * - Only one save runs at a time; changes made meanwhile are saved right after.
 * - Offline / failed saves retry automatically (and when the connection returns).
 * - Every save sends the version it is based on. If another tab or device saved first,
 *   the status becomes "conflict" and nothing is overwritten until the user chooses.
 */
export function useCloudSave({ id, version: initialVersion, updatedAt: initialUpdatedAt, title, doc }: Options) {
  const [status, setStatus] = useState<CloudStatus>("saved");
  const [savedAt, setSavedAt] = useState(initialUpdatedAt);
  const [message, setMessage] = useState<string | null>(null);
  const version = useRef(initialVersion);
  const latest = useRef({ title, doc });
  const savedSnapshot = useRef(JSON.stringify({ title, doc }));
  const inFlight = useRef(false);
  const timer = useRef<number | null>(null);
  const retries = useRef(0);
  const blocked = useRef(false); // conflict or deleted: stop autosaving

  latest.current = { title, doc };

  const run = useCallback(async (force = false) => {
    if (inFlight.current || (blocked.current && !force)) return;
    const snapshot = JSON.stringify(latest.current);
    if (snapshot === savedSnapshot.current && !force) {
      setStatus("saved");
      return;
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setStatus("offline");
      return;
    }
    inFlight.current = true;
    setStatus("saving");
    let result;
    try {
      result = await saveResumeAction({ id, version: version.current, title: latest.current.title, doc: latest.current.doc, force });
    } catch {
      result = { ok: false, message: "Connection problem." } as Awaited<ReturnType<typeof saveResumeAction>>;
    }
    inFlight.current = false;

    if (result.ok && result.version) {
      version.current = result.version;
      savedSnapshot.current = snapshot;
      retries.current = 0;
      blocked.current = false;
      setSavedAt(result.updatedAt ?? new Date().toISOString());
      setMessage(null);
      // Something changed while we were saving → save again.
      if (JSON.stringify(latest.current) !== snapshot) schedule(300);
      else setStatus("saved");
      return;
    }
    if (result.code === "conflict") {
      blocked.current = true;
      setStatus("conflict");
      setMessage(result.message ?? null);
      return;
    }
    if (result.code === "not_found") {
      blocked.current = true;
      setStatus("gone");
      setMessage(result.message ?? "This CV no longer exists.");
      return;
    }
    if (result.code === "invalid" || result.code === "auth_required") {
      setStatus("error");
      setMessage(result.message ?? null);
      return;
    }
    // Temporary problem → retry with a growing delay.
    setStatus(typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "error");
    setMessage(result.message ?? null);
    const delay = RETRY_MS[Math.min(retries.current, RETRY_MS.length - 1)];
    retries.current += 1;
    schedule(delay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const schedule = useCallback(
    (delay = DEBOUNCE_MS) => {
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void run(), delay);
    },
    [run],
  );

  // Every change → mark unsaved and save soon.
  useEffect(() => {
    if (blocked.current) return;
    if (JSON.stringify({ title, doc }) === savedSnapshot.current) {
      // e.g. Undo back to the saved copy
      if (timer.current) window.clearTimeout(timer.current);
      setStatus((current) => (current === "unsaved" ? "saved" : current));
      return;
    }
    setStatus((current) => (current === "saving" ? current : "unsaved"));
    schedule();
  }, [title, doc, schedule]);

  // Back online → save straight away.
  useEffect(() => {
    const online = () => !blocked.current && void run();
    const offline = () => setStatus((s) => (s === "saved" ? s : "offline"));
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, [run]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (JSON.stringify(latest.current) !== savedSnapshot.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, []);

  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);

  /** Conflict: keep this version (overwrites the other copy). */
  const keepMine = useCallback(() => {
    blocked.current = false;
    void run(true);
  }, [run]);

  /** Conflict: the editor loaded the latest copy; continue from it. */
  const adoptLatest = useCallback((next: { version: number; updatedAt: string; title: string; doc: ResumeDocument }) => {
    version.current = next.version;
    savedSnapshot.current = JSON.stringify({ title: next.title, doc: next.doc });
    blocked.current = false;
    retries.current = 0;
    setSavedAt(next.updatedAt);
    setMessage(null);
    setStatus("saved");
  }, []);

  const saveNow = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    retries.current = 0;
    void run();
  }, [run]);

  return { status, savedAt, message, saveNow, keepMine, adoptLatest };
}
