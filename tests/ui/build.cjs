// Offline build: bundles the real project source with small stubs for Next.js-only
// modules, and compiles the real globals.css with Tailwind v4.
const fs = require("fs");
const path = require("path");
const NM = process.env.TOOLS_NODE_MODULES || path.resolve(__dirname, "../../node_modules");
const esbuild = require(path.join(NM, "esbuild"));
const tailwind = require(path.join(NM, "tailwindcss/dist/lib.js"));

const PROJECT = path.resolve(__dirname, "../..");
const SRC = path.join(PROJECT, "src");
const OUT = path.join(__dirname, "dist");
fs.mkdirSync(OUT, { recursive: true });

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}
const sourceFiles = walk(SRC).filter((f) => /\.(tsx?|css)$/.test(f));

// 1) Generate a lucide-react stub that exports every icon name the project imports.
const iconNames = new Set();
for (const file of sourceFiles) {
  const text = fs.readFileSync(file, "utf8");
  for (const match of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*"lucide-react"/g)) {
    for (const raw of match[1].split(",")) {
      const name = raw.trim();
      if (name && !name.startsWith("type ")) iconNames.add(name);
    }
  }
}
const lucideStub =
  `import { createElement } from "react";\n` +
  `const make = (n) => function Icon({ className, strokeWidth = 2, ...rest }) {\n` +
  `  return createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth, strokeLinecap: "round", className: className ?? "size-6", "data-icon": n, ...rest },\n` +
  `    createElement("circle", { cx: 12, cy: 12, r: 8 }), createElement("path", { d: "M8 12h8M12 8v8" }));\n` +
  `};\n` +
  [...iconNames].map((n) => `export const ${n} = make("${n}");`).join("\n");
fs.writeFileSync(path.join(__dirname, "stubs/lucide-react.jsx"), lucideStub);

(async () => {
  // 2) Bundle JS
  await esbuild.build({
    entryPoints: [path.join(__dirname, "main.tsx")],
    bundle: true,
    format: "iife",
    outfile: path.join(OUT, "app.js"),
    jsx: "automatic",
    tsconfig: path.join(PROJECT, "tsconfig.json"),
    nodePaths: [NM],
    alias: {
      "next/link": path.join(__dirname, "stubs/next-link.tsx"),
      "next/navigation": path.join(__dirname, "stubs/next-navigation.ts"),
      "framer-motion": path.join(__dirname, "stubs/framer-motion.tsx"),
      "lucide-react": path.join(__dirname, "stubs/lucide-react.jsx"),
      "@/app/(auth)/actions": path.join(__dirname, "stubs/auth-actions.ts"),
      "@/app/dashboard/actions": path.join(__dirname, "stubs/dashboard-actions.ts"),
      "@/app/onboarding/actions": path.join(__dirname, "stubs/onboarding-actions.ts"),
      "@/lib/supabase/client": path.join(__dirname, "stubs/supabase-client.ts"),
      "@/app/templates/actions": path.join(__dirname, "stubs/template-actions.ts"),
      "@/app/dashboard/resumes/actions": path.join(__dirname, "stubs/resume-actions.ts"),
      "@/app/ai/actions": path.join(__dirname, "stubs/ai-actions.ts"),
      "@/app/admin/actions": path.join(__dirname, "stubs/admin-actions.ts"),
      "@/app/billing/actions": path.join(__dirname, "stubs/billing-actions.ts"),
      "@/lib/payments/config": path.join(__dirname, "stubs/payments-config.ts"),
      "@/lib/platform/load": path.join(__dirname, "stubs/platform-load.ts"),
      "@/lib/legal": path.join(__dirname, "stubs/legal.ts"),
      "@/lib/ops/readiness": path.join(__dirname, "stubs/readiness.ts"),
      "@/lib/admin/auth": path.join(__dirname, "stubs/admin-auth.ts"),
      "@/lib/admin/data": path.join(__dirname, "stubs/admin-data.ts"),
      "@/lib/ai/config": path.join(__dirname, "stubs/ai-config.ts"),
    },
    external: [],
    loader: { ".css": "empty", ".svg": "empty" },
    define: {
      "process.env.NODE_ENV": '"production"',
      "process.env.NEXT_PUBLIC_SITE_URL": "undefined",
      "process.env.NEXT_PUBLIC_SUPABASE_URL": '"https://test.supabase.co"',
      "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": '"anon-test-key"',
      "process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED": '"false"',
    },
    logLevel: "warning",
  });

  // 3) Compile Tailwind CSS from the project's real globals.css
  const cssPath = path.join(SRC, "app/globals.css");
  const compiler = await tailwind.compile(fs.readFileSync(cssPath, "utf8"), {
    base: path.dirname(cssPath),
    async loadStylesheet(id, base) {
      const file = id === "tailwindcss" ? path.join(NM, "tailwindcss/index.css") : path.resolve(base, id);
      return { path: file, base: path.dirname(file), content: fs.readFileSync(file, "utf8") };
    },
    async loadModule() {
      throw new Error("no modules");
    },
  });
  const candidates = new Set();
  for (const file of sourceFiles.filter((f) => /\.tsx?$/.test(f))) {
    const text = fs.readFileSync(file, "utf8");
    for (const token of text.split(/[\s"'`{}<>;]+/)) {
      if (!token) continue;
      candidates.add(token);
      candidates.add(token.replace(/[,)]+$/, ""));
    }
  }
  const css = compiler.build([...candidates]);
  fs.writeFileSync(path.join(OUT, "app.css"), css);

  fs.writeFileSync(
    path.join(OUT, "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>:root{--font-inter:"Inter";--font-sora:"Inter Display";--nf-poppins:"Poppins";--nf-montserrat:"Montserrat";--nf-lora:"Lora";--nf-playfair:"Crimson Text";--nf-space:"DM Sans";--nf-dmserif:"Bitter"}</style>
<link rel="stylesheet" href="app.css"></head>
<body class="min-h-screen font-sans antialiased"><div id="root"></div><script src="app.js"></script></body></html>`,
  );
  console.log(`Built. icons=${iconNames.size} css=${(css.length / 1024).toFixed(0)}KB`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
