/**
 * Font pairings used by the resume templates and the editor.
 * The CSS variables (--nf-*) are created by next/font in src/app/layout.tsx.
 */
export type FontPairingKey = "modern" | "elegant" | "clean" | "bold" | "tech" | "classic" | "editorial";

export interface FontPairing {
  label: string;
  heading: string;
  body: string;
}

const poppins = "var(--nf-poppins), ui-sans-serif, sans-serif";
const montserrat = "var(--nf-montserrat), ui-sans-serif, sans-serif";
const playfair = "var(--nf-playfair), Georgia, serif";
const lora = "var(--nf-lora), Georgia, serif";
const space = "var(--nf-space), ui-sans-serif, sans-serif";
const dmSerif = "var(--nf-dmserif), Georgia, serif";
const inter = "var(--font-inter), ui-sans-serif, sans-serif";

export const fontPairings: Record<FontPairingKey, FontPairing> = {
  modern: { label: "Modern", heading: poppins, body: poppins },
  elegant: { label: "Elegant", heading: playfair, body: lora },
  clean: { label: "Clean", heading: inter, body: inter },
  bold: { label: "Bold", heading: montserrat, body: montserrat },
  tech: { label: "Tech", heading: space, body: inter },
  classic: { label: "Classic", heading: dmSerif, body: inter },
  editorial: { label: "Editorial", heading: playfair, body: montserrat },
};

export const fontPairingKeys = Object.keys(fontPairings) as FontPairingKey[];
