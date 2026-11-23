"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CloudOff,
  CloudUpload,
  Download,
  Eye,
  Loader2,
  MousePointerClick,
  Palette,
  PenLine,
  Redo2,
  RotateCcw,
  Sparkles,
  Undo2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type ChangeEvent, type ReactNode } from "react";
import { importBrowserResumeAction, loadResumeAction, recordDownloadAction, uploadResumePhotoAction } from "@/app/dashboard/resumes/actions";
import { AiProvider } from "@/components/builder/AiAssist";
import { ContentPanel, type ContentActions } from "@/components/builder/ContentPanel";
import { DesignPanel } from "@/components/builder/DesignPanel";
import { useCloudSave, type CloudStatus } from "@/components/builder/useCloudSave";
import { useHistory } from "@/components/builder/useHistory";
import { ResumeEditContext, type ResumeEditApi, type ResumeListPath } from "@/components/resume/ResumeEditContext";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Logo } from "@/components/ui/Logo";
import { toast } from "@/components/ui/Toaster";
import { fontPairingKeys, type FontPairingKey } from "@/config/fonts";
import { getAnyTemplateBySlug, canUseTemplate, getTemplateBySlug, resumeTemplates } from "@/config/templates";
import {
  STORAGE_KEY,
  addItem,
  createDocument,
  designForTemplate,
  isResumeDocument,
  moveItem,
  readPhoto,
  removeAt,
  setPath,
  type ResumeDesign,
  type ResumeDocument,
} from "@/lib/resume/document";
import { basicDesign, hasAdvancedCustomization } from "@/lib/resume/validate";
import { cn, timeAgo } from "@/lib/utils";
import type { CloudResume, EditorAiStatus } from "@/types/dashboard";
import type { ResumeData, ResumeTemplate } from "@/types/resume";

type Tab = "content" | "design" | "preview";
type Update = (change: (doc: ResumeDocument) => ResumeDocument, key?: string) => void;

/** Style choices passed from the template preview page (?accent=&font=&size=&photo=). */
function designFromLink(templateSlug: string, params: URLSearchParams): ResumeDesign | null {
  const template = getTemplateBySlug(templateSlug);
  if (!template) return null;
  const design = designForTemplate(template);
  const accent = params.get("accent");
  const font = params.get("font");
  const size = Number(params.get("size"));
  if (accent && /^#[0-9a-fA-F]{6}$/.test(accent)) design.accent = accent;
  if (font && (fontPairingKeys as string[]).includes(font)) design.pairing = font as FontPairingKey;
  if ([0.9, 1, 1.1].includes(size)) design.textScale = size;
  if (params.get("photo") === "0") design.showPhoto = false;
  return design;
}

export interface ResumeBuilderProps {
  /** The signed-in user's plan ("free" for visitors). Premium templates can be edited; PDF export needs a paid plan. */
  plan?: string;
  signedIn?: boolean;
  /** A CV from the account: edits autosave to the database. Without it, the editor saves in this browser. */
  cloud?: CloudResume;
  /** AI availability (configured on the server? signed in? which plan). Omit to hide AI helpers. */
  ai?: EditorAiStatus;
}

export function ResumeBuilder({ plan = "free", signedIn = false, cloud, ai }: ResumeBuilderProps) {
  const editor = cloud ? <CloudEditor plan={plan} resume={cloud} withAi={Boolean(ai)} /> : <LocalEditor plan={plan} signedIn={signedIn} withAi={Boolean(ai)} />;
  return ai ? <AiProvider status={ai}>{editor}</AiProvider> : editor;
}

/* ================================================================== */
/* Account CV: autosaves to the database                              */
/* ================================================================== */
function CloudEditor({ plan, resume, withAi }: { plan: string; resume: CloudResume; withAi: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const history = useHistory<ResumeDocument>(resume.doc);
  const [title, setTitle] = useState(resume.title);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();
  const save = useCloudSave({ id: resume.id, version: resume.version, updatedAt: resume.updatedAt, title, doc: history.value });

  useEffect(() => {
    if (searchParams.get("download") === "1") {
      window.history.replaceState(null, "", window.location.pathname);
      window.setTimeout(() => document.getElementById("download-pdf")?.click(), 700);
    }
  }, [searchParams]);

  const onPhotoFile = async (file: File) => {
    setPhotoBusy(true);
    try {
      const dataUrl = await readPhoto(file, 800);
      const blob = await (await fetch(dataUrl)).blob();
      const form = new FormData();
      form.append("photo", new File([blob], "photo.jpg", { type: "image/jpeg" }));
      const result = await uploadResumePhotoAction(resume.id, form);
      if (!result.ok || !result.photoUrl) throw new Error(result.message ?? "Photo upload failed.");
      setPhotoError(null);
      const url = result.photoUrl;
      history.set((doc) => ({ ...doc, data: { ...doc.data, photo: url }, design: { ...doc.design, showPhoto: true } }));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Photo upload failed.");
    } finally {
      setPhotoBusy(false);
    }
  };

  const loadLatest = () =>
    startLoading(async () => {
      const result = await loadResumeAction(resume.id);
      if (!result.ok || !result.resume) {
        toast.error(result.message ?? "Couldn't load the latest copy.");
        return;
      }
      history.reset(result.resume.doc);
      setTitle(result.resume.title);
      save.adoptLatest({ version: result.resume.version, updatedAt: result.resume.updatedAt, title: result.resume.title, doc: result.resume.doc });
      toast.success("Loaded the latest saved version.");
    });

  const banner =
    save.status === "conflict" ? (
      <div role="alert" className="mb-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
        <p className="flex items-start gap-2 font-semibold">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          This CV was changed in another tab or device.
        </p>
        <p className="mt-1 text-xs">Your latest edits are kept here and nothing was overwritten. Choose which version to keep:</p>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          <button type="button" onClick={loadLatest} disabled={loading} className="min-h-11 rounded-full bg-white px-3 text-sm font-semibold ring-1 ring-amber-300 hover:bg-amber-100">
            {loading ? "Loading…" : "Load the other version"}
          </button>
          <button type="button" onClick={save.keepMine} className="min-h-11 rounded-full bg-amber-500 px-3 text-sm font-semibold text-white hover:bg-amber-600">
            Keep my version
          </button>
        </div>
      </div>
    ) : save.status === "gone" ? (
      <div role="alert" className="mb-3 rounded-2xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
        <p className="font-semibold">This CV was deleted (maybe in another tab).</p>
        <p className="mt-1 text-xs">Your edits can&apos;t be saved here any more.</p>
        <Link href="/dashboard/resumes" className="mt-2 inline-flex min-h-10 items-center font-semibold underline">
          Back to My CVs
        </Link>
      </div>
    ) : null;

  return (
    <EditorShell
      doc={history.value}
      update={history.set}
      undo={history.undo}
      redo={history.redo}
      canUndo={history.canUndo}
      canRedo={history.canRedo}
      plan={plan}
      onPhotoFile={onPhotoFile}
      withAi={withAi}
      resumeId={resume.id}
      photoBusy={photoBusy}
      photoError={photoError}
      banner={banner}
      back={
        <button
          type="button"
          onClick={() => router.push("/dashboard/resumes")}
          aria-label="Back to My CVs"
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-ink/5"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>
      }
      info={
        <div className="min-w-0 flex-1">
          <label htmlFor="cv-title" className="sr-only">
            CV name
          </label>
          <input
            id="cv-title"
            value={title}
            maxLength={80}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={() => !title.trim() && setTitle(resume.title)}
            className="w-full max-w-xs truncate rounded-lg bg-transparent px-1 py-0.5 text-sm font-semibold text-ink outline-none hover:bg-ink/5 focus:bg-white focus:ring-2 focus:ring-brand-purple/30"
          />
          <SaveStatus status={save.status} savedAt={save.savedAt} message={save.message} onRetry={save.saveNow} />
        </div>
      }
    />
  );
}

function SaveStatus({ status, savedAt, message, onRetry }: { status: CloudStatus; savedAt: string; message: string | null; onRetry: () => void }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => tick((n) => n + 1), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const common = "flex items-center gap-1 px-1 text-xs";
  return (
    <p role="status" aria-live="polite" className={common} data-save-status={status}>
      {status === "saving" ? (
        <>
          <Loader2 className="size-3.5 animate-spin text-brand-purple" aria-hidden="true" />
          <span className="text-ink-soft">Saving…</span>
        </>
      ) : status === "unsaved" ? (
        <>
          <CloudUpload className="size-3.5 text-ink-soft" aria-hidden="true" />
          <span className="text-ink-soft">Unsaved changes</span>
        </>
      ) : status === "offline" ? (
        <>
          <CloudOff className="size-3.5 text-amber-600" aria-hidden="true" />
          <span className="text-amber-700">Offline — will save when you&apos;re back online</span>
        </>
      ) : status === "error" ? (
        <>
          <AlertTriangle className="size-3.5 text-amber-600" aria-hidden="true" />
          <span className="truncate text-amber-700">{message ?? "Couldn't save"}</span>
          <button type="button" onClick={onRetry} className="ml-1 font-semibold text-brand-purple underline">
            Retry
          </button>
        </>
      ) : status === "conflict" ? (
        <span className="font-semibold text-amber-700">Changed elsewhere — choose a version</span>
      ) : status === "gone" ? (
        <span className="font-semibold text-red-700">CV deleted</span>
      ) : (
        <>
          <CheckCircle2 className="size-3.5 text-success" aria-hidden="true" />
          <span className="text-ink-soft">Saved to your account · {timeAgo(savedAt)}</span>
        </>
      )}
    </p>
  );
}

/* ================================================================== */
/* Guest / quick editor: saves in this browser                        */
/* ================================================================== */
function LocalEditor({ plan, signedIn, withAi }: { plan: string; signedIn: boolean; withAi: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateParam = searchParams.get("template");
  const downloadParam = searchParams.get("download") === "1";

  const history = useHistory<ResumeDocument>(() => {
    const fresh = createDocument(templateParam);
    const linked = templateParam ? designFromLink(templateParam, new URLSearchParams(searchParams.toString())) : null;
    return linked ? { ...fresh, design: linked } : fresh;
  });
  const doc = history.value;
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "error">("idle");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [moving, startMoving] = useTransition();

  // Load the CV saved in this browser (keeps the template chosen in the URL).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const saved: unknown = raw ? JSON.parse(raw) : null;
      if (isResumeDocument(saved)) {
        const linked = templateParam ? designFromLink(templateParam, new URLSearchParams(searchParams.toString())) : null;
        history.reset(linked ? { ...saved, design: linked } : saved);
      }
    } catch {
      // Storage unavailable (private mode, etc.): start fresh.
    }
    setLoaded(true);
    if (templateParam || downloadParam) window.history.replaceState(null, "", window.location.pathname);
    if (downloadParam) window.setTimeout(() => document.getElementById("download-pdf")?.click(), 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateParam, downloadParam]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
      window.localStorage.setItem(`${STORAGE_KEY}.updatedAt`, new Date().toISOString());
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }, [doc, loaded]);

  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 3500);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  const onPhotoFile = async (file: File) => {
    try {
      const photo = await readPhoto(file);
      setPhotoError(null);
      history.set((current) => ({ ...current, data: { ...current.data, photo }, design: { ...current.design, showPhoto: true } }));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Could not load this photo.");
    }
  };

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    setPhotoError(null);
    history.set(() => createDocument(doc.design.templateSlug));
  };

  const moveToAccount = () =>
    startMoving(async () => {
      const result = await importBrowserResumeAction(doc, doc.data.photo.startsWith("data:") ? doc.data.photo : undefined);
      if (result.ok && result.id) {
        try {
          window.localStorage.setItem(`${STORAGE_KEY}.importedAs`, result.id);
        } catch {
          // ignore
        }
        toast.success("Saved to your account.");
        router.push(`/editor/${result.id}`);
      } else toast.error(result.message ?? "Couldn't save to your account.");
    });

  const template = getAnyTemplateBySlug(doc.design.templateSlug) ?? resumeTemplates[0];
  const banner = signedIn ? (
    <div className="mb-3 flex flex-col gap-2 rounded-2xl bg-brand-purple/5 p-3 text-sm text-ink ring-1 ring-brand-purple/20 sm:flex-row sm:items-center sm:justify-between">
      <span>This CV is only saved in this browser.</span>
      <button type="button" onClick={moveToAccount} disabled={moving} className="min-h-10 shrink-0 rounded-full bg-brand-gradient px-4 text-sm font-semibold text-white disabled:opacity-60">
        {moving ? "Saving…" : "Save to My Account"}
      </button>
    </div>
  ) : (
    <div className="mb-3 flex flex-col gap-2 rounded-2xl bg-white p-3 text-sm text-ink-soft ring-1 ring-ink/10 sm:flex-row sm:items-center sm:justify-between">
      <span>Saved in this browser only. Create a free account to keep CVs on every device.</span>
      <Link href="/register" className="inline-flex min-h-11 shrink-0 items-center font-semibold text-brand-purple underline">
        Create free account
      </Link>
    </div>
  );

  return (
    <EditorShell
      doc={doc}
      update={history.set}
      undo={history.undo}
      redo={history.redo}
      canUndo={history.canUndo}
      canRedo={history.canRedo}
      plan={plan}
      onPhotoFile={onPhotoFile}
      withAi={withAi}
      photoError={photoError}
      banner={banner}
      back={
        <Link href="/" aria-label="Go to homepage" className="shrink-0 rounded-lg">
          <span className="sm:hidden">
            <Logo size={34} showName={false} />
          </span>
          <span className="hidden sm:inline">
            <Logo size={34} />
          </span>
        </Link>
      }
      info={
        <div className="ml-1 min-w-0 max-md:sr-only">
          <h1 className="truncate text-sm font-semibold text-ink">Resume Editor</h1>
          <p className="truncate text-xs text-ink-soft">
            {template.name} template ·{" "}
            {saveState === "error" ? (
              <span className="text-amber-600">Could not save in this browser (photo may be too large)</span>
            ) : saveState === "saved" ? (
              "Saved in this browser"
            ) : (
              "Loading…"
            )}
          </p>
        </div>
      }
      extraActions={
        <button
          type="button"
          onClick={reset}
          className={cn(
            "flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold transition",
            confirmReset ? "bg-red-50 text-red-600 ring-1 ring-red-200" : "text-ink-soft hover:bg-ink/5 hover:text-ink",
          )}
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          <span className={confirmReset ? "" : "hidden xl:inline"}>{confirmReset ? "Tap again to reset" : "Start over"}</span>
        </button>
      }
    />
  );
}

/* ================================================================== */
/* Shared editor UI                                                   */
/* ================================================================== */
interface EditorShellProps {
  doc: ResumeDocument;
  update: Update;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  plan: string;
  onPhotoFile: (file: File) => Promise<void>;
  photoBusy?: boolean;
  photoError: string | null;
  back: ReactNode;
  info: ReactNode;
  banner?: ReactNode;
  extraActions?: ReactNode;
  withAi?: boolean;
  /** Account CV id (for the download log). */
  resumeId?: string;
}

interface Notice {
  title: string;
  description: string;
  confirmLabel: string;
  href?: string;
  action?: "design";
}

function EditorShell({ doc, update, undo, redo, canUndo, canRedo, plan, onPhotoFile, photoBusy, photoError, back, info, banner, extraActions, withAi = false, resumeId }: EditorShellProps) {
  const [tab, setTab] = useState<Tab>("content");
  const router = useRouter();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [printReady, setPrintReady] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const template = getAnyTemplateBySlug(doc.design.templateSlug) ?? resumeTemplates[0];

  // Ctrl/Cmd+Z = undo, Ctrl/Cmd+Shift+Z or Ctrl+Y = redo (text fields keep their own undo while typing).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const updateData = useCallback((change: (data: ResumeData) => ResumeData, key?: string) => update((current) => ({ ...current, data: change(current.data) }), key), [update]);
  const updateDesign = useCallback((patch: Partial<ResumeDesign>) => update((current) => ({ ...current, design: { ...current.design, ...patch } })), [update]);
  const pickPhoto = useCallback(() => fileInput.current?.click(), []);

  const onPhotoSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void onPhotoFile(file);
  };

  const actions: ContentActions = useMemo(
    () => ({
      set: (path, value) => updateData((data) => setPath(data, path, value), `set:${path}`),
      add: (list, value) => updateData((data) => addItem(data, list, value)),
      remove: (list, index) => updateData((data) => removeAt(data, list, index)),
      move: (list, index, direction) => updateData((data) => moveItem(data, list, index, direction)),
      pickPhoto,
      removePhoto: () => updateData((data) => ({ ...data, photo: "" })),
      setBullets: (jobIndex, bullets) =>
        updateData((data) => ({ ...data, experience: data.experience.map((job, i) => (i === jobIndex ? { ...job, bullets: bullets.slice(0, 12) } : job)) })),
    }),
    [updateData, pickPhoto],
  );

  const editApi: ResumeEditApi = useMemo(
    () => ({
      editable: true,
      update: (path: string, value: string) => updateData((data) => setPath(data, path, value), `set:${path}`),
      addItem: (list: ResumeListPath) => updateData((data) => addItem(data, list)),
      pickPhoto,
    }),
    [updateData, pickPhoto],
  );

  const chooseTemplate = (next: ResumeTemplate) =>
    update((current) => ({ ...current, design: { ...designForTemplate(next), showPhoto: current.design.showPhoto, textScale: current.design.textScale ?? 1 } }));

  const locked = !canUseTemplate(template, plan);
  // Free plan = basic customization: the template's own colors/font, standard size (the server applies the same rule).
  const design = hasAdvancedCustomization(plan) ? doc.design : basicDesign(doc.design);

  // Print only after the server has allowed the download (Free: 3 a month). The print copy only exists while printing.
  useEffect(() => {
    const done = () => setPrintReady(false);
    window.addEventListener("afterprint", done);
    return () => window.removeEventListener("afterprint", done);
  }, []);

  const download = async () => {
    if (locked) {
      setNotice({
        title: "Download needs Premium",
        description: `${template.name} is a Premium template. You can keep previewing and editing it. Downloading it as a PDF needs a Premium or Pro plan. Switch to a free template to download now, or upgrade.`,
        confirmLabel: "Choose a Free Template",
        action: "design",
      });
      return;
    }
    setDownloading(true);
    try {
      const result = await recordDownloadAction(resumeId ?? null, template.slug);
      if (result.ok) {
        if (typeof result.downloadsLeft === "number") toast.info(`${result.downloadsLeft} free PDF download${result.downloadsLeft === 1 ? "" : "s"} left this month.`);
        setPrintReady(true);
        window.setTimeout(() => window.print(), 80);
      } else if (result.code === "auth_required") {
        setNotice({ title: "Create a free account to download", description: "It's free and takes a minute. Your CV in this browser stays as it is, and you can save it to your account.", confirmLabel: "Create Free Account", href: "/register" });
      } else if (result.code === "download_limit") {
        setNotice({ title: "Monthly downloads used", description: result.message ?? "You've used this month's free downloads.", confirmLabel: "See Plans", href: "/pricing" });
      } else {
        toast.error(result.message ?? "Couldn't start the download.");
      }
    } catch {
      toast.error("Connection problem. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  // Does the CV fit on one A4 page? Measured on an invisible copy at exact A4 size with the same
  // fitting the PDF uses (text shrinks up to 15% before anything would be cut off).
  const [fit, setFit] = useState<{ fits: boolean; scale: number }>({ fits: true, scale: 1 });
  const onFit = useCallback((info: { fits: boolean; scale: number }) => {
    setFit((prev) => (prev.fits === info.fits && Math.abs(prev.scale - info.scale) < 0.001 ? prev : { fits: info.fits, scale: info.scale }));
  }, []);
  const chosenScale = doc.design.textScale ?? 1;
  const fitNote = !fit.fits
    ? "Your CV is longer than one A4 page, even with smaller text. Shorten some sections or choose a more compact template — otherwise the end will be cut off in the PDF."
    : fit.scale < chosenScale - 0.001
      ? `Your CV is a little longer than one A4 page, so the PDF uses slightly smaller text (${Math.round((fit.scale / chosenScale) * 100)}%) to fit everything.`
      : null;

  const previewProps = {
    variant: template.variant,
    accent: design.accent,
    data: doc.data,
    pairing: design.pairing,
    photoShape: design.photoShape,
    showPhoto: design.showPhoto,
    textScale: design.textScale ?? 1,
  };

  const tabs: { key: Tab; label: string; icon: typeof PenLine }[] = [
    { key: "content", label: "Content", icon: PenLine },
    { key: "design", label: "Design", icon: Palette },
    { key: "preview", label: "Preview", icon: Eye },
  ];

  const historyButton = "flex size-11 items-center justify-center rounded-full text-ink transition hover:bg-ink/5 disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <>
      <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={onPhotoSelected} aria-hidden="true" tabIndex={-1} />

      <div className="flex min-h-screen flex-col bg-mist/60 print:hidden">
        <header className="sticky top-0 z-40 border-b border-ink/5 bg-white/90 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-1.5 px-2 sm:gap-3 sm:px-5">
            {back}
            {info}
            <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
              <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)" className={historyButton}>
                <Undo2 className="size-5" aria-hidden="true" />
              </button>
              <button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)" className={historyButton}>
                <Redo2 className="size-5" aria-hidden="true" />
              </button>
              {extraActions}
              <button
                type="button"
                id="download-pdf"
                onClick={() => void download()}
                disabled={downloading}
                className="flex h-11 items-center gap-2 rounded-full bg-brand-gradient px-4 text-sm font-semibold text-white shadow-glow transition hover:brightness-110 sm:px-5"
              >
                {downloading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
                <span className="hidden sm:inline">Download PDF</span>
                <span className="sm:hidden">PDF</span>
              </button>
            </div>
          </div>
        </header>

        <div className="flex flex-1 lg:grid lg:grid-cols-[27rem_1fr] xl:grid-cols-[30rem_1fr]">
          {/* Left: editing panels */}
          <aside className={cn("w-full lg:block lg:h-[calc(100vh-4rem)] lg:overflow-y-auto lg:border-r lg:border-ink/5", tab === "preview" && "hidden")}>
            <div className="sticky top-0 z-10 hidden gap-1 bg-mist/90 p-3 backdrop-blur lg:flex">
              {tabs.slice(0, 2).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={tab === key || (tab === "preview" && key === "content")}
                  onClick={() => setTab(key)}
                  className={cn(
                    "flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold transition",
                    tab === key || (tab === "preview" && key === "content") ? "bg-ink text-white" : "bg-white text-ink-soft hover:text-ink",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            <div className="p-3 pb-28 sm:p-5 sm:pb-28 lg:pb-8">
              {banner}
              {locked ? (
                <p role="note" className="mb-3 rounded-2xl bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200 lg:hidden">
                  <span className="font-semibold">Premium template:</span> edit freely; PDF download needs a Premium plan.
                </p>
              ) : null}
              {tab === "design" ? (
                <DesignPanel data={doc.data} design={design} template={template} plan={plan} onTemplate={chooseTemplate} onChange={updateDesign} />
              ) : (
                <ContentPanel
                  data={doc.data}
                  actions={actions}
                  showPhoto={doc.design.showPhoto}
                  photoSupported={template.supportsPhoto}
                  onToggleShowPhoto={(showPhoto) => updateDesign({ showPhoto })}
                  photoError={photoError}
                  photoBusy={photoBusy}
                  withAi={withAi}
                />
              )}
            </div>
          </aside>

          {/* Right: live, editable preview */}
          <section
            aria-label="Resume preview"
            className={cn(
              "relative w-full flex-1 overflow-x-hidden bg-linear-to-br from-brand-purple/10 via-brand-blue/10 to-brand-pink/10 lg:block lg:h-[calc(100vh-4rem)] lg:overflow-y-auto",
              tab !== "preview" && "hidden",
            )}
          >
            <div className="mx-auto max-w-[44rem] px-3 pb-28 pt-4 sm:px-8 sm:pt-8 lg:pb-12">
              {locked ? (
                <div role="note" className="mb-4 flex flex-col gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    <span className="font-semibold">{template.name} is a Premium template.</span> Preview and edit freely; PDF download needs a Premium plan.
                  </span>
                  <Link href="/templates?access=free" className="shrink-0 font-semibold text-amber-900 underline">
                    Free templates
                  </Link>
                </div>
              ) : null}
              <div className="mb-4 flex flex-wrap items-center justify-center gap-2 text-center text-xs font-medium text-ink-soft sm:text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-sm">
                  <MousePointerClick className="size-4 text-brand-purple" aria-hidden="true" />
                  Tap any text on the resume to edit it · tap the photo to change it
                </span>
              </div>
              <ResumeEditContext.Provider value={editApi}>
                <ResumePreview {...previewProps} className="rounded-lg shadow-[0_40px_80px_-30px_rgba(76,29,149,0.5)] ring-1 ring-ink/5" />
              </ResumeEditContext.Provider>
              {fitNote ? (
                <p role="status" className={cn("mt-4 rounded-2xl p-3 text-sm ring-1", fit.fits ? "bg-sky-50 text-sky-900 ring-sky-200" : "bg-amber-50 text-amber-900 ring-amber-200")}>
                  {fitNote}
                </p>
              ) : null}
              <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-soft">
                <Sparkles className="size-3.5 text-brand-purple" aria-hidden="true" />
                {withAi ? "AI writing helpers are in the Content tab." : "AI writing helpers are available in the editor."}
              </p>
            </div>
          </section>
        </div>

        {/* Mobile tab bar */}
        <nav
          aria-label="Editor views"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 gap-1 border-t border-ink/5 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur lg:hidden"
        >
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => {
                setTab(key);
                window.scrollTo({ top: 0 });
              }}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-semibold transition",
                tab === key ? "bg-brand-purple/10 text-brand-purple" : "text-ink-soft",
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      <ConfirmDialog
        open={Boolean(notice)}
        tone="default"
        title={notice?.title ?? ""}
        description={notice?.description ?? ""}
        confirmLabel={notice?.confirmLabel ?? "OK"}
        onConfirm={() => {
          const current = notice;
          setNotice(null);
          if (current?.action === "design") setTab("design");
          else if (current?.href) router.push(current.href);
        }}
        onClose={() => setNotice(null)}
      />

      {/* Print-only copy: exactly one A4 page, rendered only after "Download PDF" was allowed by the server.
          fitToPage shrinks the text slightly (max 15%) when the CV is a little longer than one page. */}
      {/* Fit check: invisible A4-size copy, never printed (so Ctrl+P can't bypass the download check). */}
      <div aria-hidden="true" className="pointer-events-none invisible fixed top-0 -left-[400mm] h-[296.5mm] w-[210mm] overflow-hidden print:hidden">
        <ResumePreview {...previewProps} fitToPage onFit={onFit} />
      </div>
      {/* Laid out off-screen at exact A4 size (so the fit can be measured), shown only when printing. */}
      <div aria-hidden="true" className="pointer-events-none fixed top-0 -left-[400mm] h-[296.5mm] w-[210mm] overflow-hidden print:static print:block">
        {printReady && !locked ? <ResumePreview {...previewProps} fitToPage /> : null}
      </div>
    </>
  );
}
