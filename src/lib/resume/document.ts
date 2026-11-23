import type { FontPairingKey } from "@/config/fonts";
import { sampleFor } from "@/config/sample-resume";
import { getTemplateBySlug, resumeTemplates } from "@/config/templates";
import type { PhotoShape, ResumeData, ResumeTemplate } from "@/types/resume";
import type { ResumeListPath } from "@/components/resume/ResumeEditContext";

/** Everything the editor needs to draw one resume. Saved in the browser for now (Phase 2: database). */
export interface ResumeDesign {
  templateSlug: string;
  accent: string;
  pairing: FontPairingKey;
  photoShape: PhotoShape;
  showPhoto: boolean;
  /** Body text size: 0.9 small, 1 standard, 1.1 large. */
  textScale?: number;
}

export interface ResumeDocument {
  version: 1;
  design: ResumeDesign;
  data: ResumeData;
}

export const STORAGE_KEY = "resumenest.resume.v1";

export function designForTemplate(template: ResumeTemplate): ResumeDesign {
  return {
    templateSlug: template.slug,
    accent: template.accents[0],
    pairing: template.pairing,
    photoShape: template.photoShape,
    showPhoto: true,
    textScale: 1,
  };
}

export function createDocument(slug?: string | null): ResumeDocument {
  const template = getTemplateBySlug(slug) ?? resumeTemplates[0];
  return { version: 1, design: designForTemplate(template), data: structuredClone(sampleFor(template.dataset)) };
}

export function isResumeDocument(value: unknown): value is ResumeDocument {
  const doc = value as ResumeDocument | null;
  return Boolean(doc && doc.version === 1 && doc.design && doc.data && Array.isArray(doc.data.skills));
}

type Container = Record<string, unknown> | unknown[];

function walk(root: ResumeData, keys: string[]): Container {
  let current: unknown = root;
  for (const key of keys) current = (current as Record<string, unknown>)[key];
  return current as Container;
}

/** Immutable "set by path": setPath(data, "experience.0.role", "Designer"). */
export function setPath(data: ResumeData, path: string, value: string): ResumeData {
  const next = structuredClone(data);
  const keys = path.split(".");
  const last = keys.pop() as string;
  const parent = walk(next, keys);
  // An emptied list item (a skill, a bullet...) is removed instead of left blank.
  if (Array.isArray(parent) && typeof parent[Number(last)] === "string" && value === "") {
    parent.splice(Number(last), 1);
  } else if (Array.isArray(parent)) {
    parent[Number(last)] = value;
  } else {
    (parent as Record<string, unknown>)[last] = value;
  }
  return next;
}

export function removeAt(data: ResumeData, list: string, index: number): ResumeData {
  const next = structuredClone(data);
  (walk(next, list.split(".")) as unknown[]).splice(index, 1);
  return next;
}

export function moveItem(data: ResumeData, list: string, index: number, direction: -1 | 1): ResumeData {
  const next = structuredClone(data);
  const items = walk(next, list.split(".")) as unknown[];
  const target = index + direction;
  if (target < 0 || target >= items.length) return data;
  [items[index], items[target]] = [items[target], items[index]];
  return next;
}

export function newItemFor(list: ResumeListPath): unknown {
  if (list.endsWith(".bullets")) return "Describe an achievement with a number";
  switch (list) {
    case "skills":
      return "New skill";
    case "languages":
      return "Language";
    case "certifications":
      return "Certification";
    case "experience":
      return { role: "Job Title", company: "Company Name", period: "2024 – Present", bullets: ["Describe an achievement with a number"] };
    case "education":
      return { school: "School or University", degree: "Degree", period: "2020 – 2024" };
    case "projects":
      return { name: "Project name", description: "What you built and the result" };
    default:
      return "";
  }
}

export function addItem(data: ResumeData, list: ResumeListPath, value?: unknown): ResumeData {
  const next = structuredClone(data);
  (walk(next, list.split(".")) as unknown[]).push(value ?? newItemFor(list));
  return next;
}

/** Shrink and compress an uploaded photo so it stays small enough to save in the browser. */
export function readPhoto(file: File, maxSize = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please choose an image file (JPG, PNG or WebP)."));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error("That image is larger than 15 MB. Please choose a smaller one."));
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error("Your browser could not process this image."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.86));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This image could not be opened. Please try another one."));
    };
    image.src = url;
  });
}
