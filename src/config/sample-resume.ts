import { sampleAvatars } from "@/config/sample-avatars";
import type { ResumeData, SampleDataset } from "@/types/resume";

/**
 * DEMO CONTENT. Fictional people used only to preview templates.
 * Never shown as real user information; previews are labelled "Demo content".
 */

export const professionalSample: ResumeData = {
  photo: sampleAvatars.alex,
  name: "Alex Morgan",
  title: "Senior Product Designer",
  email: "alex@example.com",
  phone: "+1 555 0142",
  location: "New York, USA",
  summary:
    "Product designer with 8+ years of experience crafting intuitive, accessible digital products. Leads cross-functional teams from research to launch.",
  experience: [
    {
      role: "Senior Product Designer",
      company: "Northwind Labs",
      period: "2021 – Present",
      bullets: [
        "Led onboarding redesign, lifting activation by 32%",
        "Built a design system adopted by 14 product teams",
      ],
    },
    {
      role: "Product Designer",
      company: "Brightline Studio",
      period: "2018 – 2021",
      bullets: [
        "Shipped a mobile checkout used by 2M+ customers",
        "Cut support tickets 21% with clearer UX writing",
      ],
    },
    {
      role: "UX Designer",
      company: "Orbit Digital",
      period: "2016 – 2018",
      bullets: [
        "Ran 40+ usability studies across web and mobile",
        "Produced prototypes for 12 client projects",
      ],
    },
  ],
  education: [
    { school: "Parsons School of Design", degree: "BFA, Communication Design", period: "2012 – 2016" },
  ],
  skills: ["Figma", "Prototyping", "User Research", "Design Systems", "Accessibility", "Webflow"],
  languages: ["English", "Spanish"],
  certifications: ["Google UX Design Certificate", "NN/g UX Certification"],
  projects: [
    { name: "Design System 2.0", description: "Unified tokens and components for 14 teams" },
  ],
};

export const studentSample: ResumeData = {
  photo: sampleAvatars.sofia,
  name: "Sofia Khan",
  title: "Computer Science Student",
  email: "sofia@example.com",
  phone: "+1 555 0178",
  location: "Austin, USA",
  summary:
    "Final-year Computer Science student who loves building useful web apps. Looking for a software engineering internship.",
  experience: [
    {
      role: "Frontend Intern",
      company: "Pixel Labs",
      period: "Summer 2025",
      bullets: [
        "Built reusable React components for a dashboard",
        "Improved page load time by 28%",
      ],
    },
    {
      role: "Teaching Assistant",
      company: "Intro to Programming",
      period: "2024 – 2025",
      bullets: ["Supported 60 students in weekly lab sessions"],
    },
  ],
  education: [
    { school: "State University", degree: "BSc Computer Science", period: "2022 – 2026" },
  ],
  skills: ["JavaScript", "React", "Python", "SQL", "Git", "Figma"],
  languages: ["English", "Urdu"],
  certifications: ["Dean's List 2024"],
  projects: [
    { name: "Campus Events App", description: "Mobile app used by 800+ students" },
    { name: "Study Planner", description: "Next.js productivity tool" },
  ],
};

export const techSample: ResumeData = {
  photo: sampleAvatars.omar,
  name: "Omar Siddiqui",
  title: "Senior Full-Stack Engineer",
  email: "omar.dev@example.com",
  phone: "+1 555 0193",
  location: "Toronto, Canada",
  summary:
    "Full-stack engineer with 7 years of experience building fast, reliable web platforms. Enjoys clean APIs, good tests and mentoring.",
  experience: [
    {
      role: "Senior Software Engineer",
      company: "CloudNest",
      period: "2022 – Present",
      bullets: ["Cut API latency 45% by redesigning the caching layer", "Led migration of 30 services to Kubernetes"],
    },
    {
      role: "Software Engineer",
      company: "PayLoop",
      period: "2019 – 2022",
      bullets: ["Built payment features used by 400K merchants", "Raised test coverage from 52% to 88%"],
    },
    {
      role: "Junior Developer",
      company: "AppForge",
      period: "2017 – 2019",
      bullets: ["Shipped 12 client apps with React and Node.js"],
    },
  ],
  education: [{ school: "University of Waterloo", degree: "BSc Software Engineering", period: "2013 – 2017" }],
  skills: ["TypeScript", "React", "Node.js", "PostgreSQL", "AWS", "Docker", "Kubernetes", "GraphQL"],
  languages: ["English", "Arabic"],
  certifications: ["AWS Solutions Architect", "CKA Kubernetes"],
  projects: [
    { name: "OpenQueue", description: "Open-source job queue, 2.1K GitHub stars" },
    { name: "DevMetrics", description: "Team dashboard for deployment health" },
  ],
};

export const academicSample: ResumeData = {
  photo: sampleAvatars.helen,
  name: "Dr. Helen Brooks",
  title: "Assistant Professor of Environmental Science",
  email: "h.brooks@example.edu",
  phone: "+44 20 5550 0147",
  location: "Edinburgh, UK",
  summary:
    "Researcher studying climate impacts on coastal ecosystems. 10+ peer-reviewed papers, funded projects and award-winning teaching.",
  experience: [
    {
      role: "Assistant Professor",
      company: "University of Northbridge",
      period: "2021 – Present",
      bullets: ["Lead a 6-member coastal ecology research group", "Teach Ecology 201 and Climate Science 340"],
    },
    {
      role: "Postdoctoral Research Fellow",
      company: "Marine Science Institute",
      period: "2018 – 2021",
      bullets: ["Secured £240K research grant for sediment studies"],
    },
  ],
  education: [
    { school: "University of Edinburgh", degree: "PhD Environmental Science", period: "2014 – 2018" },
    { school: "University of Leeds", degree: "MSc Marine Biology", period: "2012 – 2013" },
  ],
  skills: ["Coastal ecology", "Climate modelling", "R & Python", "Field sampling", "GIS mapping"],
  languages: ["English", "French"],
  certifications: ["Early Career Research Award, 2023", "Teaching Excellence Award, 2022"],
  projects: [
    { name: "Salt-marsh carbon storage under rising seas", description: "Journal of Coastal Research, 2024" },
    { name: "Mapping seagrass decline with satellite data", description: "Marine Ecology Progress Series, 2023" },
    { name: "Sediment flows in tidal estuaries", description: "Estuarine Science Letters, 2021" },
  ],
};

export const seniorSample: ResumeData = {
  photo: sampleAvatars.david,
  name: "David Okafor",
  title: "Operations Director",
  email: "david.okafor@example.com",
  phone: "+1 555 0166",
  location: "Chicago, USA",
  summary:
    "Operations leader with 18 years of experience scaling logistics teams, cutting costs and building high-performing cultures across three continents.",
  experience: [
    {
      role: "Operations Director",
      company: "Northline Logistics",
      period: "2018 – Present",
      bullets: ["Grew annual revenue from $40M to $95M", "Built a 120-person operations team across 4 regions"],
    },
    {
      role: "Regional Operations Manager",
      company: "Vantage Freight",
      period: "2012 – 2018",
      bullets: ["Reduced delivery costs 18% through route redesign"],
    },
    {
      role: "Operations Supervisor",
      company: "Atlas Distribution",
      period: "2006 – 2012",
      bullets: ["Improved on-time delivery from 82% to 97%"],
    },
  ],
  education: [{ school: "Northwestern University", degree: "MBA, Operations Management", period: "2004 – 2006" }],
  skills: ["Operations strategy", "P&L ownership", "Lean Six Sigma", "Team leadership", "Vendor negotiation", "Supply chain"],
  languages: ["English", "Yoruba"],
  certifications: ["Lean Six Sigma Black Belt", "PMP"],
  projects: [{ name: "Warehouse automation", description: "Saved $3.2M a year across 6 sites" }],
};

const samples: Record<SampleDataset, ResumeData> = {
  professional: professionalSample,
  student: studentSample,
  tech: techSample,
  academic: academicSample,
  senior: seniorSample,
};

/** Demo CV for a template's dataset. */
export const sampleFor = (dataset: SampleDataset): ResumeData => samples[dataset] ?? professionalSample;
