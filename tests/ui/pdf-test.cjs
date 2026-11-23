const fs = require("fs");
const path = require("path");
const { chromium } = require(process.env.TOOLS_NODE_MODULES ? require("path").join(process.env.TOOLS_NODE_MODULES, "playwright") : "playwright");
const DIST = path.join(__dirname, "dist");
const OUT = path.join(__dirname, "shots", "pdfs");
fs.mkdirSync(OUT, { recursive: true });
const slugs = ["heritage","ledger","charter","standard","aurora","zenith","pulse","vertex","mono","paper","swiss","line","sovereign","capital","summit","regent","prism","bloom","canvas","mosaic","sunrise","meridian","slate","metro","axis","campus","scholar","spark","clarity","atelier","chronicle","galaxy","noir","terminal","scholarly","faculty"];
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  let pass = 0; const fails = []; const pages = {};
  for (const slug of slugs) {
    const p = await ctx.newPage(); const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    // Real flow: the user presses Download PDF → plan check → the browser's print dialog (captured here as a PDF).
    await p.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    await p.goto(`file://${DIST}/index.html?page=${encodeURIComponent("/builder")}&q=${encodeURIComponent(`template=${slug}&as=pro`)}`);
    await p.waitForTimeout(300);
    await p.locator("#download-pdf").first().click();
    await p.waitForTimeout(500);
    if (process.env.SIMULATE_DIM && slug === "galaxy") await p.evaluate(() => document.querySelectorAll(".print\\:block li").forEach((li) => (li.style.color = "#475569")));
    const printed = await p.evaluate(() => window.__printed || 0);
    await p.emulateMedia({ media: "print" });
    const info = await p.evaluate(() => {
      const el = [...document.querySelectorAll("div")].find((d) => String(d.className).includes("print:block"));
      if (!el || getComputedStyle(el).display === "none") return { visible: false };
      const r = el.getBoundingClientRect();
      // Any text box wider than the A4 paper or poking out of it?
      // (Decorative shapes that are clipped by the paper on purpose are fine; real content must stay inside.)
      const clippedInside = (c) => { for (let a = c.parentElement; a && a !== el.parentElement; a = a.parentElement) { if (getComputedStyle(a).overflow !== "visible") { const ab = a.getBoundingClientRect(); if (ab.right <= r.right + 1 && ab.left >= r.left - 1) return true; } } return false; };
      const overflow = [...el.querySelectorAll("*")].filter((c) => { const b = c.getBoundingClientRect(); return b.width > 0 && (b.right > r.right + 1 || b.left < r.left - 1) && !(c.textContent.trim().length < 40 && clippedInside(c)); }).length;
      const clipped = [...el.querySelectorAll("p, li, h1, h2, h3, span")].filter((c) => !c.classList.contains("sr-only") && c.scrollWidth > c.clientWidth + 2 && getComputedStyle(c).overflow === "hidden").length;
      // Text contrast (WCAG): text colour against the nearest solid background (opacity included).
      const rgb = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v[3] ?? 1 }; };
      const lum = ({ r, g, b }) => [r, g, b].map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
      const canvas = document.createElement("canvas").getContext("2d");
      const toRgb = (c) => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = "#000"; canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); const d = canvas.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 }; };
      const lowContrast = []; const stat = { texts: 0, noBg: 0, checked: 0, hiddenSkip: 0 };
      for (const t of el.querySelectorAll("*")) {
        const hidden = t.closest("[aria-hidden=true], .sr-only");
        if ([...t.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 3)) stat.texts++;
        if (hidden && (hidden.classList.contains("sr-only") || hidden.textContent.trim().length < 40)) stat.hiddenSkip++;
        if (![...t.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 3) || (hidden && (hidden.classList.contains("sr-only") || hidden.textContent.trim().length < 40))) continue;
        const cs = getComputedStyle(t);
        if (cs.backgroundClip === "text" || cs.webkitBackgroundClip === "text" || toRgb(cs.color).a < 0.05) continue; // gradient-filled text
        let fg = toRgb(cs.color); let op = 1;
        for (let a = t; a && a !== el; a = a.parentElement) op *= Number(getComputedStyle(a).opacity);
        let bg = null;
        for (let a = t; a; a = a.parentElement) { const s2 = getComputedStyle(a); const b = toRgb(s2.backgroundColor); if (b.a > 0.9) { bg = b; break; } if (s2.backgroundImage !== "none" && s2.backgroundImage.includes("gradient")) {
          // Gradient background: use the average of its colour stops.
          const stops = (s2.backgroundImage.match(/rgba?\([^)]+\)|oklch\([^)]+\)|#[0-9a-f]{3,8}/gi) || []).map(toRgb).filter((c) => c.a > 0.5);
          if (stops.length) { bg = stops.reduce((acc, c) => ({ r: acc.r + c.r / stops.length, g: acc.g + c.g / stops.length, b: acc.b + c.b / stops.length, a: 1 }), { r: 0, g: 0, b: 0, a: 1 }); }
          break;
        } }
        if (!bg) { stat.noBg++; continue; }
        stat.checked++;
        const a = fg.a * op; fg = { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) };
        const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
        if (ratio < 3) lowContrast.push(`"${t.textContent.trim().slice(0, 25)}" ${ratio.toFixed(2)}`);
      }
      // Content cut off at the bottom of the A4 page (text below the paper edge is lost in the PDF).
      const below = [...el.querySelectorAll("*")].filter((c) => [...c.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) && c.getBoundingClientRect().height > 0 && c.getBoundingClientRect().bottom > r.bottom - 2 && !c.closest(".sr-only")).map((c) => `"${c.textContent.trim().slice(0, 20)}"`);
      return { visible: true, w: Math.round(r.width), h: Math.round(r.height), overflow, clipped, below, text: el.innerText.length, lowContrast, stat, hiddenEl: el.getAttribute('aria-hidden'), elTag: el.className.slice(0, 60) };
    });
    if (process.env.DEBUG_SLUG === slug) console.log("DEBUG", JSON.stringify(info).slice(0, 600));
    const file = path.join(OUT, `${slug}.pdf`);
    await p.pdf({ path: file, format: "A4", printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
    const pdf = fs.readFileSync(file, "latin1");
    const pageCount = (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length;
    pages[slug] = pageCount;
    const problems = [];
    if (errors.length) problems.push(`errors ${errors[0]}`);
    if (printed !== 1) problems.push(`print dialog opened ${printed} times`);
    if (!info.visible) problems.push("print copy not shown");
    else {
      if (info.w < 780 || info.w > 800) problems.push(`width ${info.w}px (A4 ≈ 794)`);
      if (info.overflow) problems.push(`${info.overflow} elements outside the page edges`);
      if (info.clipped) problems.push(`${info.clipped} cut-off text lines`);
      if (info.text < 300) problems.push("almost no text");
      if (info.below.length) problems.push(`text cut off at the bottom: ${info.below.slice(0, 3).join(", ")}`);
      if (info.lowContrast.length) problems.push(`hard-to-read text (contrast < 3:1): ${info.lowContrast.slice(0, 3).join(", ")}`);
    }
    if (pageCount < 1 || pageCount > 2) problems.push(`${pageCount} PDF pages`);
    problems.length ? fails.push(`${slug}: ${problems.join("; ")}`) : pass++;
    await p.close();
  }
  await browser.close();
  console.log(fails.join("\n"));
  console.log("pages per template:", Object.entries(pages).map(([k, v]) => `${k}=${v}`).join(" "));
  console.log(`\n${pass} passed, ${fails.length} failed (${slugs.length} templates)`);
})().catch((e) => { console.error(e); process.exit(1); });
