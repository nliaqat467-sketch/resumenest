import type { ResumeData, ResumeTemplate } from "@/types/resume";

/**
 * ATS (applicant tracking system) check — plain rules, no AI, no credits.
 * It looks at what most ATS software and recruiters need: contact details, standard sections,
 * clear bullet points with results, enough skills, a readable layout and keyword overlap
 * with the job description. The score is a guide, not a guarantee.
 */

export type CheckStatus = "pass" | "warn" | "fail";
export interface AtsCheck {
  id: string;
  label: string;
  status: CheckStatus;
  tip: string;
  weight: number;
}
export interface AtsReport {
  score: number;
  checks: AtsCheck[];
  wordCount: number;
  keywords: { matched: string[]; missing: string[]; matchPercent: number } | null;
}

const ACTION_VERBS = new Set(
  "achieved built created delivered designed developed drove grew implemented improved increased launched led managed mentored optimized organized planned reduced resolved saved shipped streamlined supported trained wrote analyzed automated coordinated established executed generated negotiated owned produced redesigned scaled taught boosted cut won".split(" "),
);

const STOPWORDS = new Set(
  ("a about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its itself just me more most my no nor not now of off on once only or other our ours out over own same she should so some such than that the their theirs them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours " +
    "job role work team company candidate candidates position looking join ability strong excellent experience years year required requirements preferred plus including etc using use within across new well must responsibilities responsible skills skill knowledge working opportunity apply benefits salary based environment ideal great good help make makes making hiring hire build building write writing improve improving will want seeking ensure day days per like able other team's across along ideally bonus").split(" "),
);

const words = (text: string) => text.toLowerCase().match(/[a-z][a-z0-9+#.\-]*[a-z0-9+#]|[a-z]/g) ?? [];

export function resumeText(data: ResumeData) {
  return [
    data.name,
    data.title,
    data.summary,
    ...data.experience.flatMap((job) => [job.role, job.company, ...job.bullets]),
    ...data.education.flatMap((item) => [item.school, item.degree]),
    ...data.skills,
    ...data.languages,
    ...data.certifications,
    ...data.projects.flatMap((item) => [item.name, item.description]),
  ]
    .filter(Boolean)
    .join(" \n ");
}

/** The most important words/phrases of a job description (single words and two-word phrases). */
export function extractKeywords(jobDescription: string, max = 25): string[] {
  const tokens = words(jobDescription);
  const singles = new Map<string, { count: number; first: number }>();
  const pairs = new Map<string, number>();
  tokens.forEach((word, i) => {
    const useful = !STOPWORDS.has(word) && word.length > 1 && !/^\d+$/.test(word);
    if (useful) singles.set(word, { count: (singles.get(word)?.count ?? 0) + 1, first: singles.get(word)?.first ?? i });
    const next = tokens[i + 1];
    if (useful && next && !STOPWORDS.has(next) && next.length > 2) pairs.set(`${word} ${next}`, (pairs.get(`${word} ${next}`) ?? 0) + 1);
  });
  // Phrases only when they repeat (e.g. "customer service" twice) — single mentions are kept as words.
  const phrases = [...pairs.entries()].filter(([, count]) => count >= 2).sort((a, b) => b[1] - a[1]).map(([phrase]) => phrase);
  const ranked = [...singles.entries()]
    .filter(([word]) => !phrases.some((phrase) => phrase.split(" ").includes(word)))
    .sort((a, b) => b[1].count - a[1].count || a[1].first - b[1].first)
    .map(([word]) => word);
  return [...phrases, ...ranked].slice(0, max);
}

export function analyzeResume(data: ResumeData, template: ResumeTemplate | undefined, jobDescription = ""): AtsReport {
  const text = resumeText(data);
  const wordCount = words(text).length;
  const bullets = data.experience.flatMap((job) => job.bullets.filter((b) => b.trim()));
  const summaryWords = words(data.summary).length;
  const verbBullets = bullets.filter((b) => ACTION_VERBS.has(words(b)[0] ?? "")).length;
  const numberBullets = bullets.filter((b) => /\d/.test(b)).length;

  const checks: AtsCheck[] = [
    {
      id: "contact",
      label: "Contact details",
      weight: 12,
      status: data.email && data.phone ? "pass" : data.email || data.phone ? "warn" : "fail",
      tip: data.email && data.phone ? "Email and phone are easy to find." : "Add both an email address and a phone number so recruiters can reach you.",
    },
    {
      id: "title",
      label: "Job title under your name",
      weight: 6,
      status: data.title.trim() ? "pass" : "fail",
      tip: data.title.trim() ? "A clear target title helps ATS match you to the role." : "Add the job title you're applying for under your name.",
    },
    {
      id: "summary",
      label: "Professional summary",
      weight: 10,
      status: summaryWords >= 30 && summaryWords <= 120 ? "pass" : summaryWords > 0 ? "warn" : "fail",
      tip: summaryWords === 0 ? "Add a 2–4 sentence summary of who you are and what you offer." : summaryWords < 30 ? "Your summary is very short. Aim for 30–120 words." : summaryWords > 120 ? "Your summary is long. Keep it under 120 words." : "Good length.",
    },
    {
      id: "experience",
      label: "Work experience",
      weight: 14,
      status: data.experience.length && bullets.length >= 2 ? "pass" : data.experience.length ? "warn" : "fail",
      tip: !data.experience.length ? "Add your work experience (internships and volunteer work count too)." : bullets.length < 2 ? "Add 2–5 bullet points to each job." : "Experience section is clear.",
    },
    {
      id: "verbs",
      label: "Bullets start with action verbs",
      weight: 8,
      status: !bullets.length ? "fail" : verbBullets / bullets.length >= 0.6 ? "pass" : "warn",
      tip: !bullets.length ? "Write bullet points that start with verbs like Led, Built, Improved." : verbBullets / bullets.length >= 0.6 ? "Strong, active wording." : "Start more bullets with action verbs (Led, Built, Reduced, Launched).",
    },
    {
      id: "numbers",
      label: "Results with numbers",
      weight: 10,
      status: !bullets.length ? "fail" : numberBullets / bullets.length >= 0.4 ? "pass" : numberBullets ? "warn" : "fail",
      tip: numberBullets / Math.max(1, bullets.length) >= 0.4 ? "Good use of measurable results." : "Add numbers to show impact (%, time saved, revenue, users, team size).",
    },
    {
      id: "skills",
      label: "Skills section",
      weight: 10,
      status: data.skills.length >= 6 ? "pass" : data.skills.length >= 3 ? "warn" : "fail",
      tip: data.skills.length >= 6 ? `${data.skills.length} skills listed.` : "List at least 6 relevant skills, using the same words as job ads.",
    },
    {
      id: "education",
      label: "Education",
      weight: 6,
      status: data.education.length ? "pass" : "warn",
      tip: data.education.length ? "Education is included." : "Add your highest qualification or training.",
    },
    {
      id: "length",
      label: "Length",
      weight: 8,
      status: wordCount >= 250 && wordCount <= 850 ? "pass" : wordCount >= 150 ? "warn" : "fail",
      tip: wordCount < 250 ? `About ${wordCount} words. Most strong one-page CVs have 250–850.` : wordCount > 850 ? `About ${wordCount} words. Trim to the most relevant points.` : `About ${wordCount} words — a good one-page length.`,
    },
    {
      id: "layout",
      label: "ATS-friendly design",
      weight: 6,
      status: template?.atsFriendly ? "pass" : "warn",
      tip: template?.atsFriendly ? `${template.name} uses a layout ATS software reads well.` : `${template?.name ?? "This template"} is a design-led layout. For online applications, an ATS-friendly template is safer.`,
    },
  ];

  let keywords: AtsReport["keywords"] = null;
  if (jobDescription.trim().length >= 40) {
    const wanted = extractKeywords(jobDescription);
    const haystack = ` ${words(text).join(" ")} `;
    const matched = wanted.filter((k) => haystack.includes(` ${k} `));
    const missing = wanted.filter((k) => !matched.includes(k));
    const matchPercent = wanted.length ? Math.round((matched.length / wanted.length) * 100) : 0;
    keywords = { matched, missing, matchPercent };
    checks.push({
      id: "keywords",
      label: "Matches the job description",
      weight: 20,
      status: matchPercent >= 60 ? "pass" : matchPercent >= 35 ? "warn" : "fail",
      tip: matchPercent >= 60 ? `${matchPercent}% of the job's key terms appear in your CV.` : `Only ${matchPercent}% of the job's key terms appear. Add the missing ones you genuinely have.`,
    });
  }

  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  const earned = checks.reduce((sum, c) => sum + (c.status === "pass" ? c.weight : c.status === "warn" ? c.weight * 0.5 : 0), 0);
  return { score: Math.round((earned / total) * 100), checks, wordCount, keywords };
}
