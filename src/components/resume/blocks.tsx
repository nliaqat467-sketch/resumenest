"use client";

import { Mail, MapPin, Phone } from "lucide-react";
import { createContext, useContext, type CSSProperties } from "react";
import { useResumeEdit, type ResumeListPath } from "@/components/resume/ResumeEditContext";
import { cn, initials } from "@/lib/utils";
import type { PhotoShape, ResumeData } from "@/types/resume";

/** Shared, editable building blocks used by every resume layout. */

export interface RenderState {
  d: ResumeData;
  accent: string;
  shape: PhotoShape;
  showPhoto: boolean;
}

export const RenderContext = createContext<RenderState | null>(null);
export const useR = () => useContext(RenderContext) as RenderState;

/** color-mix helper: mix a color with white (or another color). */
export const mix = (color: string, percent: number, base = "white") => `color-mix(in srgb, ${color} ${percent}%, ${base})`;

/* ================================================================== */
/* Editable building blocks                                           */
/* ================================================================== */

/** Text that becomes click-to-edit inside the editor. */
export function E({ p, children, className, style }: { p: string; children: string; className?: string; style?: CSSProperties }) {
  const edit = useResumeEdit();
  if (!edit?.editable) {
    return (
      <span className={className} style={style}>
        {children}
      </span>
    );
  }
  return (
    <span
      key={children}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      data-placeholder="Click to type"
      className={cn(
        "resume-editable cursor-text rounded-[0.5cqw] outline-none transition-colors hover:bg-[#7c3aed1f] focus:bg-white focus:text-slate-900 focus:shadow-[0_0_0_0.35cqw_#7c3aed]",
        className,
      )}
      style={style}
      onBlur={(event) => edit.update(p, (event.currentTarget.textContent ?? "").replace(/\s+/g, " ").trim())}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    >
      {children}
    </span>
  );
}

/** "+ Add" button shown on the resume only in edit mode (never printed). */
export function Add({ list, label, className }: { list: ResumeListPath; label: string; className?: string }) {
  const edit = useResumeEdit();
  if (!edit?.editable) return null;
  return (
    <button
      type="button"
      onClick={() => edit.addItem(list)}
      className={cn(
        "mt-[1cqw] inline-flex items-center rounded-full border border-dashed border-current px-[1.6cqw] py-[0.3cqw] text-[1.7cqw] font-semibold opacity-60 transition hover:opacity-100 print:hidden",
        className,
      )}
    >
      + {label}
    </button>
  );
}

export const radius: Record<PhotoShape, string> = { circle: "50%", rounded: "22%", square: "4%" };

export function Photo({ className, style, fallbackStyle }: { className?: string; style?: CSSProperties; fallbackStyle?: CSSProperties }) {
  const { d, shape, showPhoto } = useR();
  const edit = useResumeEdit();
  if (!showPhoto) return null;

  const content = d.photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={d.photo} alt="" draggable={false} className="size-full object-cover" />
  ) : (
    <span className="flex size-full items-center justify-center text-[1.3em] font-bold" style={fallbackStyle}>
      {initials(d.name) || "+"}
    </span>
  );
  const shared = cn("relative block shrink-0 overflow-hidden", className);
  const shapeStyle = { borderRadius: radius[shape], ...style };

  if (edit?.editable) {
    return (
      <button type="button" onClick={edit.pickPhoto} title="Change photo" className={cn(shared, "group/photo")} style={shapeStyle}>
        {content}
        <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-center text-[1.8cqw] font-semibold leading-tight text-white opacity-0 transition group-hover/photo:opacity-100 print:hidden">
          {d.photo ? "Change photo" : "Add photo"}
        </span>
      </button>
    );
  }
  return (
    <span className={shared} style={shapeStyle}>
      {content}
    </span>
  );
}

export function Contact({ className, iconStyle, inline = false }: { className?: string; iconStyle?: CSSProperties; inline?: boolean }) {
  const { d } = useR();
  const items = [
    { icon: Mail, key: "email", value: d.email },
    { icon: Phone, key: "phone", value: d.phone },
    { icon: MapPin, key: "location", value: d.location },
  ];
  return (
    <div className={cn(inline ? "flex flex-wrap gap-x-[3cqw] gap-y-[0.8cqw]" : "space-y-[1cqw]", className)}>
      {items.map(({ icon: Icon, key, value }) => (
        <div key={key} className="flex min-w-0 items-center gap-[1.2cqw]">
          <Icon className="size-[2.3cqw] shrink-0" style={iconStyle} aria-hidden="true" />
          <E p={key} className="min-w-0 break-words">
            {value}
          </E>
        </div>
      ))}
    </div>
  );
}

export function Bullets({ job, items, dot }: { job: number; items: string[]; dot?: string }) {
  return (
    <ul className="mt-[0.6cqw] space-y-[0.4cqw]">
      {items.map((item, index) => (
        <li key={`${index}-${item}`} className="flex gap-[1.2cqw]">
          <span className="mt-[1cqw] size-[0.8cqw] shrink-0 rounded-full" style={{ background: dot ?? "currentColor", opacity: dot ? 1 : 0.5 }} />
          <E p={`experience.${job}.bullets.${index}`}>{item}</E>
        </li>
      ))}
    </ul>
  );
}

export function Jobs({
  accent,
  titleClass = "font-bold text-slate-900",
  companyStyle,
  dot,
  gap = "mt-[2.2cqw]",
}: {
  accent: string;
  titleClass?: string;
  companyStyle?: CSSProperties;
  dot?: string;
  gap?: string;
}) {
  const { d } = useR();
  return (
    <>
      {d.experience.map((job, i) => (
        <div key={i} className={gap}>
          <div className="flex items-baseline justify-between gap-[2cqw]">
            <E p={`experience.${i}.role`} className={titleClass}>
              {job.role}
            </E>
            <E p={`experience.${i}.period`} className="shrink-0 text-[1.8cqw] opacity-80">
              {job.period}
            </E>
          </div>
          <E p={`experience.${i}.company`} className="block font-semibold" style={companyStyle ?? { color: accent }}>
            {job.company}
          </E>
          <Bullets job={i} items={job.bullets} dot={dot} />
        </div>
      ))}
      <Add list="experience" label="Experience" />
    </>
  );
}

export function Education({ titleClass = "font-semibold text-slate-900", inline = false }: { titleClass?: string; inline?: boolean }) {
  const { d } = useR();
  return (
    <>
      {d.education.map((edu, i) =>
        inline ? (
          <div key={i} className="mt-[1.4cqw] flex items-baseline justify-between gap-[2cqw]">
            <p>
              <E p={`education.${i}.degree`} className={titleClass}>
                {edu.degree}
              </E>
              {", "}
              <E p={`education.${i}.school`}>{edu.school}</E>
            </p>
            <E p={`education.${i}.period`} className="shrink-0 text-[1.8cqw] opacity-80">
              {edu.period}
            </E>
          </div>
        ) : (
          <div key={i} className="mt-[1.4cqw]">
            <E p={`education.${i}.degree`} className={cn("block", titleClass)}>
              {edu.degree}
            </E>
            <E p={`education.${i}.school`} className="block opacity-85">
              {edu.school}
            </E>
            <E p={`education.${i}.period`} className="block text-[1.8cqw] opacity-80">
              {edu.period}
            </E>
          </div>
        ),
      )}
      <Add list="education" label="Education" />
    </>
  );
}

type ChipList = "skills" | "languages" | "certifications";

export function Chips({ list, chipClass, chipStyle, label }: { list: ChipList; chipClass?: string; chipStyle?: CSSProperties; label: string }) {
  const { d } = useR();
  return (
    <div className="mt-[1.4cqw] flex flex-wrap gap-[1.1cqw]">
      {d[list].map((item, i) => (
        <E
          key={`${i}-${item}`}
          p={`${list}.${i}`}
          className={cn("rounded-full px-[2cqw] py-[0.6cqw] text-[1.85cqw] font-semibold", chipClass)}
          style={chipStyle}
        >
          {item}
        </E>
      ))}
      <Add list={list} label={label} className="mt-0" />
    </div>
  );
}

export function SkillBars({ track, bar, levels = true }: { track: string; bar: string; levels?: boolean }) {
  const { d } = useR();
  return (
    <div className="mt-[1.2cqw] space-y-[1.3cqw]">
      {d.skills.map((skill, i) => (
        <div key={`${i}-${skill}`}>
          <E p={`skills.${i}`} className="block">
            {skill}
          </E>
          {levels ? (
            <div className="mt-[0.5cqw] h-[0.9cqw] rounded-full" style={{ background: track }}>
              <div className="h-full rounded-full" style={{ background: bar, width: `${Math.max(55, 95 - (i % 5) * 9)}%` }} />
            </div>
          ) : null}
        </div>
      ))}
      <Add list="skills" label="Skill" />
    </div>
  );
}

export function TextList({ list, separator = " · ", label }: { list: ChipList; separator?: string; label: string }) {
  const { d } = useR();
  return (
    <p className="mt-[1cqw]">
      {d[list].map((item, i) => (
        <span key={`${i}-${item}`}>
          {i > 0 ? separator : null}
          <E p={`${list}.${i}`}>{item}</E>
        </span>
      ))}{" "}
      <Add list={list} label={label} className="mt-0" />
    </p>
  );
}

export function Projects({ titleClass = "font-bold text-slate-900" }: { titleClass?: string }) {
  const { d } = useR();
  return (
    <>
      {d.projects.map((project, i) => (
        <p key={i} className="mt-[1.2cqw]">
          <E p={`projects.${i}.name`} className={titleClass}>
            {project.name}
          </E>
          {" — "}
          <E p={`projects.${i}.description`}>{project.description}</E>
        </p>
      ))}
      <Add list="projects" label="Project" />
    </>
  );
}

export const Name = ({ className, style }: { className?: string; style?: CSSProperties }) => {
  const { d } = useR();
  return (
    <E p="name" className={cn("block font-heading", className)} style={style}>
      {d.name}
    </E>
  );
};

export const Title = ({ className, style }: { className?: string; style?: CSSProperties }) => {
  const { d } = useR();
  return (
    <E p="title" className={cn("block", className)} style={style}>
      {d.title}
    </E>
  );
};

export const Summary = ({ className }: { className?: string }) => {
  const { d } = useR();
  return (
    <E p="summary" className={cn("mt-[1.2cqw] block", className)}>
      {d.summary}
    </E>
  );
};


export function SkillDots() {
  const { d, accent } = useR();
  return (
    <div className="mt-[1.2cqw] space-y-[1cqw]">
      {d.skills.map((skill, i) => (
        <div key={`${i}-${skill}`} className="flex items-center justify-between gap-[1.4cqw]">
          <E p={`skills.${i}`} className="min-w-0">
            {skill}
          </E>
          <span className="flex shrink-0 gap-[0.6cqw]">
            {[0, 1, 2, 3, 4].map((dot) => (
              <span key={dot} className="size-[1.2cqw] rounded-full" style={{ background: dot < 5 - (i % 3) ? accent : mix(accent, 20) }} />
            ))}
          </span>
        </div>
      ))}
      <Add list="skills" label="Skill" />
    </div>
  );
}

export function SkillListDiamond() {
  const { d, accent } = useR();
  return (
    <>
      {d.skills.map((skill, i) => (
        <div key={`${i}-${skill}`} className="flex items-center gap-[1.4cqw]">
          <span className="size-[1.1cqw] shrink-0 rotate-45" style={{ background: accent }} />
          <E p={`skills.${i}`}>{skill}</E>
        </div>
      ))}
      <Add list="skills" label="Skill" />
    </>
  );
}
