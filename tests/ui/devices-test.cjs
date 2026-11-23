const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium, devices } = require(process.env.TOOLS_NODE_MODULES ? require("path").join(process.env.TOOLS_NODE_MODULES, "playwright") : "playwright");
const DIST = path.join(__dirname, "dist");

(async () => {
  const nextConfig = (await import(require("url").pathToFileURL(require("path").resolve(__dirname, "../../next.config.mjs")).href)).default;
  const csp = (await nextConfig.headers())[0].headers.find((h) => h.key === "Content-Security-Policy").value;
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    const file = path.join(DIST, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] ?? "application/octet-stream", "Content-Security-Policy": csp });
    fs.createReadStream(file).pipe(res);
  }).listen(4173);

  const matrix = {
    "Android small (320)": { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: devices["Galaxy S8"].userAgent },
    "Galaxy S8 (360)": devices["Galaxy S8"],
    "Pixel 7 (412)": devices["Pixel 7"],
    "iPhone SE (375)": devices["iPhone SE"],
    "iPhone 15 Pro Max (430)": devices["iPhone 15 Pro Max"],
    "iPad Mini portrait (768)": devices["iPad Mini"],
    "iPad Pro landscape (1366)": devices["iPad Pro 11 landscape"],
    "Laptop (1280)": { viewport: { width: 1280, height: 800 } },
    "Desktop (1920)": { viewport: { width: 1920, height: 1080 } },
    "Android landscape (915)": devices["Pixel 7 landscape"],
  };
  const pages = [
    ["/", ""], ["/templates", ""], ["/templates/aurora", ""], ["/pricing", ""], ["/features", ""], ["/builder", "template=prism"], ["/login", ""], ["/register", ""],
    ["/privacy", ""], ["/terms", ""], ["/refunds", ""], ["/cookies", ""], ["/contact", ""], ["/about", ""],
    ["/dashboard", ""], ["/dashboard/resumes", ""], ["/dashboard/ai-generator", "as=pro"], ["/dashboard/cover-letters", "as=pro"], ["/dashboard/ats-analyzer", ""], ["/dashboard/settings", ""],
    ["/dashboard/billing", "billing=stripe"], ["/checkout", "gw=both"], ["/invoices/detail", ""], ["/billing/return", "state=paid"],
    ["/admin", "as=super_admin"], ["/admin/users", "as=super_admin"], ["/admin/settings", "as=super_admin"],
  ];
  const browser = await chromium.launch();
  let pass = 0; const fails = []; const cspViolations = new Set();
  for (const [name, device] of Object.entries(matrix)) {
    const ctx = await browser.newContext({ ...device, reducedMotion: "reduce" });
    for (const [route, q] of pages) {
      const p = await ctx.newPage(); const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => { if (m.type() === "error") { if (/Content Security Policy/i.test(m.text())) cspViolations.add(m.text().slice(0, 200)); else errors.push(m.text()); } });
      await p.goto(`http://localhost:4173/index.html?page=${encodeURIComponent(route)}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
      await p.waitForTimeout(250);
      const info = await p.evaluate(() => {
        const iw = innerWidth;
        const off = document.documentElement.scrollWidth > iw ? [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > iw + 1 && !el.closest("[class*=overflow-x-auto]")).slice(0, 3).map((el) => `${el.tagName}.${String(el.className).slice(0, 60)}`) : [];
        const tiny = [...document.querySelectorAll("p, li, a, button, label, span")].filter((el) => { const r = el.getBoundingClientRect(); const fs = parseFloat(getComputedStyle(el).fontSize); return r.width > 0 && el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2) && fs < 10 && !el.closest("[aria-hidden=true], .resume-paper, [data-resume], svg"); }).length;
        return { overflow: document.documentElement.scrollWidth - iw, off, h1: document.querySelectorAll("h1").length, tiny };
      });
      const label = `${name} ${route}`;
      const problems = [];
      if (errors.length) problems.push(`errors: ${errors.slice(0, 2).join(" | ")}`);
      if (info.overflow > 0) problems.push(`sideways scroll ${info.overflow}px ${info.off.join(", ")}`);
      if (info.h1 !== 1) problems.push(`${info.h1} h1`);
      problems.length ? fails.push(`${label}: ${problems.join("; ")}`) : pass++;
      await p.close();
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(fails.join("\n"));
  console.log(`CSP violations: ${cspViolations.size ? [...cspViolations].join("\n") : "none"}`);
  console.log(`\n${pass} passed, ${fails.length} failed (${Object.keys(matrix).length} devices × ${pages.length} pages)`);
})().catch((e) => { console.error(e); process.exit(1); });
