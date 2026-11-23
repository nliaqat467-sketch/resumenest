export interface FaqItem {
  question: string;
  answer: string;
}

export const faqItems: FaqItem[] = [
  {
    question: "How does the AI CV builder work?",
    answer:
      "Pick a template and add your details. On Premium, AI can write your summary, achievements and skills; on Pro it can also draft a whole CV, write cover letters and review your CV for a job. You stay in control: AI suggestions are only applied when you choose them.",
  },
  {
    question: "Can I customize templates?",
    answer:
      "Yes. Edit any text right on the CV, switch between 36 designs, add or remove sections' items and choose your photo style. The Free plan uses each template's own colors and font; Premium unlocks every color, font and text size.",
  },
  {
    question: "Can I download my CV as PDF?",
    answer:
      "Yes. Tap Download PDF to save a clean A4 PDF. The Free plan includes 3 downloads a month; Premium and Pro are unlimited.",
  },
  {
    question: "Are templates ATS-friendly?",
    answer:
      "Our templates use clear structure and real, selectable text. The dedicated ATS-Friendly template keeps the layout extra simple for the strictest applicant tracking systems, and the ATS checker flags issues in any design.",
  },
  {
    question: "Is there a free plan?",
    answer:
      "Yes, $0 forever: 14 free templates, 1 CV, 3 PDF downloads a month and the ATS score check. Premium adds all templates, unlimited CVs and downloads, and AI writing. Pro adds the advanced AI tools.",
  },
  {
    question: "Can I create multiple CVs?",
    answer:
      "Yes, on Premium and Pro: unlimited CVs, for example one for each role or industry. The Free plan includes one CV.",
  },
  {
    question: "How can I pay, and can I cancel?",
    answer:
      "In Pakistan you can pay in rupees with Safepay (local cards, bank account and wallets). Anywhere else, pay by card in US dollars with Stripe. Card plans renew automatically and you can turn renewal off anytime in Billing; Safepay plans are paid in advance and never charged automatically. Every payment comes with an invoice.",
  },
];
