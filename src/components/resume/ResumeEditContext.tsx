"use client";

import { createContext, useContext } from "react";

/** List fields that can grow from buttons on the resume or in the editor. */
export type ResumeListPath =
  | "skills"
  | "languages"
  | "certifications"
  | "experience"
  | "education"
  | "projects"
  | `experience.${number}.bullets`;

export interface ResumeEditApi {
  editable: boolean;
  /** Set a text value, e.g. update("experience.0.role", "Designer"). */
  update: (path: string, value: string) => void;
  addItem: (list: ResumeListPath) => void;
  pickPhoto: () => void;
}

export const ResumeEditContext = createContext<ResumeEditApi | null>(null);

export function useResumeEdit(): ResumeEditApi | null {
  return useContext(ResumeEditContext);
}
