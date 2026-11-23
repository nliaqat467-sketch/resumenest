export interface Testimonial {
  quote: string;
  name: string;
  role: string;
  /** Always true for now. Set to false only for real, verified customer reviews. */
  isSample: boolean;
}

export const testimonialsDisclaimer =
  "Sample testimonials: demo content for design purposes only. They are not real customer reviews.";

export const sampleTestimonials: Testimonial[] = [
  {
    quote:
      "The template previews made it easy to pick a layout, and the AI suggestions saved me an hour of rewriting.",
    name: "Maya Patel",
    role: "Marketing Specialist",
    isSample: true,
  },
  {
    quote:
      "Seeing the ATS checks next to my resume made the whole process feel less like guesswork and more like a plan.",
    name: "Daniel Kim",
    role: "Software Engineer",
    isSample: true,
  },
  {
    quote:
      "The student template gave my very first resume a polished look without needing any design skills.",
    name: "Laura Fernández",
    role: "Recent Graduate",
    isSample: true,
  },
];
