import {
  FileText,
  Mail,
  MessagesSquare,
  PenLine,
  ScanSearch,
  Target,
  UserRound,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import type { IconTone } from "@/components/ui/IconBadge";

export type FeatureTone = Extract<IconTone, "purple" | "blue" | "pink">;

export interface AiFeature {
  /** Used for /features#<id> links. */
  id: string;
  title: string;
  description: string;
  highlights: string[];
  icon: LucideIcon;
  tone: FeatureTone;
}

/** AI tools are designed here and built in a later phase (no AI is connected yet). */
export const aiFeatures: AiFeature[] = [
  {
    id: "resume-generator",
    title: "AI Resume Generator",
    description: "Answer a few simple questions and get a complete, well-structured first draft in seconds.",
    highlights: ["Guided questions", "Full draft in one click", "Matches your chosen template"],
    icon: FileText,
    tone: "purple",
  },
  {
    id: "summary-writer",
    title: "AI Summary Writer",
    description: "Turn your background into a sharp professional summary tailored to the role you want.",
    highlights: ["Three tone options", "Role-specific wording", "Short and long versions"],
    icon: UserRound,
    tone: "blue",
  },
  {
    id: "experience-enhancer",
    title: "AI Experience Enhancer",
    description: "Rewrite rough notes into achievement-focused bullet points with strong action verbs.",
    highlights: ["Action verbs", "Adds measurable results", "Keeps your facts"],
    icon: PenLine,
    tone: "pink",
  },
  {
    id: "skills-assistant",
    title: "AI Skills Assistant",
    description: "Discover the hard and soft skills employers expect for your role, and add them in a tap.",
    highlights: ["Industry suggestions", "Hard and soft skills", "One-tap add"],
    icon: Wand2,
    tone: "purple",
  },
  {
    id: "cover-letter",
    title: "AI Cover Letter Generator",
    description: "Create a personalized cover letter that matches your resume and the job description.",
    highlights: ["Uses your resume", "Tailored to the job", "Same design as your CV"],
    icon: Mail,
    tone: "blue",
  },
  {
    id: "ats-analyzer",
    title: "ATS Resume Analyzer",
    description: "Get a clear ATS score with formatting checks and simple fixes you can apply right away.",
    highlights: ["Score out of 100", "Formatting checks", "Actionable fixes"],
    icon: ScanSearch,
    tone: "pink",
  },
  {
    id: "job-matching",
    title: "Job Matching Assistant",
    description: "Paste a job post to see your match score and the keywords your resume is missing.",
    highlights: ["Match percentage", "Missing keywords", "Tailor in one tap"],
    icon: Target,
    tone: "purple",
  },
  {
    id: "interview-prep",
    title: "Interview Preparation",
    description: "Practice likely interview questions based on your resume and the role, with answer tips.",
    highlights: ["Role-based questions", "Answer tips", "Practice anytime"],
    icon: MessagesSquare,
    tone: "blue",
  },
];
