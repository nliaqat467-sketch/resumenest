// Generates src/app/opengraph-image.png (1200×630, link previews), twitter-image.png and apple-icon.png (180×180)
// from the logo. Re-run after changing the brand name:  node scripts/generate-brand-images.mjs "Your Brand"
// Needs the "sharp" package (npm i -D sharp) on the machine where you run it.
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const name = process.argv[2] ?? "ResumeNest";
const icon = readFileSync(new URL("../src/app/icon.svg", import.meta.url), "utf8");
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const inner = icon.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#1e0b3d"/><stop offset="0.55" stop-color="#2b1470"/><stop offset="1" stop-color="#4a0f3f"/>
    </linearGradient>
    <radialGradient id="glow" cx="980" cy="120" r="420" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ec4899" stop-opacity="0.45"/><stop offset="1" stop-color="#ec4899" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/><rect width="1200" height="630" fill="url(#glow)"/>
  <g transform="translate(80 80) scale(2.4)">${inner}</g>
  <text x="200" y="135" font-family="Inter, DejaVu Sans, sans-serif" font-size="40" font-weight="700" fill="#ffffff">${esc(name)}</text>
  <text x="80" y="330" font-family="Inter, DejaVu Sans, sans-serif" font-size="76" font-weight="800" fill="#ffffff">Build a Resume That</text>
  <text x="80" y="420" font-family="Inter, DejaVu Sans, sans-serif" font-size="76" font-weight="800" fill="#f9a8d4">Opens Doors.</text>
  <text x="80" y="510" font-family="Inter, DejaVu Sans, sans-serif" font-size="32" fill="#ddd6fe">36 professional templates · AI writing · ATS-friendly PDFs</text>
</svg>`;

await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile(new URL("../src/app/opengraph-image.png", import.meta.url).pathname);
writeFileSync(new URL("../src/app/twitter-image.png", import.meta.url), readFileSync(new URL("../src/app/opengraph-image.png", import.meta.url)));
await sharp(Buffer.from(icon), { density: 600 }).resize(180, 180).flatten({ background: "#ffffff" }).png().toFile(new URL("../src/app/apple-icon.png", import.meta.url).pathname);
writeFileSync(new URL("../src/app/opengraph-image.alt.txt", import.meta.url), `${name} — Build a resume that opens doors`);
writeFileSync(new URL("../src/app/twitter-image.alt.txt", import.meta.url), `${name} — Build a resume that opens doors`);
console.log("Brand images written to src/app/");
