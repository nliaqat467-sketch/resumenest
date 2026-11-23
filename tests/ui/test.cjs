const fs = require("fs");
const path = require("path");
const { chromium } = require(process.env.TOOLS_NODE_MODULES ? require("path").join(process.env.TOOLS_NODE_MODULES, "playwright") : "playwright");

const DIST = path.join(__dirname, "dist");
const SHOTS = path.join(__dirname, "shots");
fs.mkdirSync(SHOTS, { recursive: true });

const ROUTES = ["/", "/templates", "/templates/aurora", "/templates/scholarly", "/builder", "/design-system", "/forgot-password", "/reset-password", "/verify-email", "/onboarding", "/dashboard/resumes", "/dashboard/templates", "/dashboard/settings", "/dashboard/profile", "/dashboard/help", "/dashboard/ai-generator", "/dashboard/cover-letters", "/dashboard/ats-analyzer", "/features", "/pricing", "/login", "/register", "/dashboard", "/about", "/contact", "/privacy", "/terms", "/checkout", "/dashboard/billing", "/refunds", "/cookies"];
const EXTRA = ["/does-not-exist", "/__error", "/__loading"];
const url = (page, q = "") => `file://${DIST}/index.html?page=${encodeURIComponent(page)}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
const slug = (p) => (p === "/" ? "home" : p.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, ""));

const problems = [];
const results = [];
const check = (ok, label) => {
  results.push(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) problems.push(label);
};

(async () => {
  const browser = await chromium.launch();
  const viewports = {
    mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
    desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  };

  const pageIds = {};
  const allLinks = new Set();

  for (const [name, options] of Object.entries(viewports)) {
    const context = await browser.newContext({ ...options, reducedMotion: "reduce" });
    for (const route of [...ROUTES, ...EXTRA]) {
      const page = await context.newPage();
      const errors = [];
      page.on("console", (msg) => msg.type() === "error" && errors.push(msg.text()));
      page.on("pageerror", (err) => errors.push(err.message));
      await page.goto(url(route));
      await page.waitForTimeout(250);

      const info = await page.evaluate(() => {
        const iw = window.innerWidth;
        const sw = document.documentElement.scrollWidth;
        const offenders =
          sw > iw
            ? [...document.querySelectorAll("body *")]
                .filter((el) => el.getBoundingClientRect().right > iw + 1)
                .slice(0, 6)
                .map((el) => `${el.tagName}.${String(el.className?.baseVal ?? el.className).slice(0, 90)}`)
            : [];
        const links = [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"));
        const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
        const h1 = [...document.querySelectorAll("h1")].map((h) => h.textContent.trim());
        const smallTargets = [...document.querySelectorAll("a, button")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && r.height < 32 && style.display !== "inline";
          })
          .slice(0, 5)
          .map((el) => `${el.tagName}:${el.textContent.trim().slice(0, 30)}(${Math.round(el.getBoundingClientRect().height)}px)`);
        return { iw, sw, offenders, links, ids, h1, smallTargets, height: document.documentElement.scrollHeight };
      });

      check(info.sw <= info.iw, `[${name}] ${route} no horizontal overflow (scrollWidth ${info.sw} / ${info.iw}) ${info.offenders.join(" | ")}`);
      if (route !== "/__error") check(errors.length === 0, `[${name}] ${route} no console errors ${errors.slice(0, 3).join(" | ")}`);
      if (route !== "/__loading") check(info.h1.length === 1, `[${name}] ${route} has exactly one h1 (${info.h1.length})`);
      if (name === "mobile" && info.smallTargets.length) results.push(`INFO  [mobile] ${route} small tap targets: ${info.smallTargets.join(", ")}`);
      info.links.forEach((href) => allLinks.add(href.startsWith("#") ? `${route}${href}` : href));
      pageIds[route] = new Set([...(pageIds[route] ?? []), ...info.ids]);

      if (ROUTES.includes(route) || route === "/does-not-exist") {
        await page.screenshot({ path: path.join(SHOTS, `${name}-${slug(route)}.png`), fullPage: true });
      }
      await page.close();
    }
    await context.close();
  }

  // ---- Link check -------------------------------------------------------
  for (const href of allLinks) {
    if (/^(https?:|mailto:)/.test(href) || href.startsWith("/api/")) continue;
    const [pathPart, hash] = href.split("#");
    const cleanPath = pathPart.split("?")[0] || "/";
    const slugs = ["heritage","ledger","charter","standard","aurora","zenith","pulse","vertex","mono","paper","swiss","line","sovereign","capital","summit","regent","prism","bloom","canvas","mosaic","sunrise","meridian","slate","metro","axis","campus","scholar","spark","clarity","atelier","chronicle","galaxy","noir","terminal","scholarly","faculty"];
    const okTemplate = cleanPath.startsWith("/templates/") && slugs.includes(cleanPath.slice(11));
    const okInvoice = /^\/invoices\/INV-\d{4}-\d{6}$/.test(cleanPath);
    check(ROUTES.includes(cleanPath) || okTemplate || okInvoice, `link ${href} points to an existing page`);
    if (hash) check(Boolean(pageIds[cleanPath]?.has(hash)), `link ${href} anchor #${hash} exists`);
  }
  results.push(`INFO  ${allLinks.size} unique links checked`);

  // ---- Interactions (mobile) ---------------------------------------------
  const ctx = await browser.newContext({ ...viewports.mobile, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(url("/"));

  await page.getByRole("button", { name: "Open menu" }).click();
  check(await page.locator("#mobile-menu").isVisible(), "mobile menu opens");
  await page.screenshot({ path: path.join(SHOTS, "i-mobile-menu.png") });
  check(await page.evaluate(() => document.body.style.overflow === "hidden"), "page scroll locked while menu open");
  await page.keyboard.press("Escape");
  check((await page.locator("#mobile-menu").count()) === 0, "mobile menu closes with Escape");

  const firstSwatch = page.getByRole("button", { name: "Color option 2" }).first();
  await firstSwatch.click();
  check((await firstSwatch.getAttribute("aria-pressed")) === "true", "template color swatch switches");

  await page.getByRole("button", { name: "Preview" }).first().click();
  const dialog = page.getByRole("dialog");
  check(await dialog.isVisible(), "template preview modal opens");
  await page.screenshot({ path: path.join(SHOTS, "i-preview-modal.png") });
  await page.keyboard.press("Escape");
  check((await page.getByRole("dialog").count()) === 0, "preview modal closes with Escape");

  const editor = page.locator("#editor");
  await editor.getByRole("tab", { name: "Fonts" }).click();
  await editor.getByRole("button", { name: /Elegant/ }).click();
  check((await editor.getByRole("button", { name: /Elegant/ }).getAttribute("aria-pressed")) === "true", "editor showcase: font pairing changes");
  await editor.getByRole("tab", { name: "Colors" }).click();
  await editor.getByRole("button", { name: "Accent #ec4899" }).click();
  await editor.getByRole("tab", { name: "Layout" }).click();
  await editor.getByRole("button", { name: "Prism layout" }).click();
  check(await editor.getByText("· Prism").isVisible(), "editor showcase: layout changes the preview");
  await editor.getByRole("tab", { name: "Sections" }).click();
  await editor.getByRole("button", { name: "Hide Skills" }).click();
  check((await editor.getByRole("button", { name: "Show Skills" }).count()) === 1, "editor showcase: section toggle");
  await editor.getByRole("tab", { name: "Layout" }).click();
  await editor.screenshot({ path: path.join(SHOTS, "i-editor.png") });

  // category tabs on homepage
  await page.locator("#templates").getByRole("button", { name: /^Executive/ }).click();
  check((await page.locator("#templates article").count()) === 4, "homepage category tab filters templates (Executive = 4)");
  check((await page.locator("#templates article").first().getByText(/^(Free|Premium)$/).count()) === 1, "homepage template cards show Free/Premium label");

  const faq = page.getByRole("button", { name: "Can I customize templates?" });
  await faq.click();
  check((await faq.getAttribute("aria-expanded")) === "true", "FAQ item expands");
  check(
    (await page.getByRole("button", { name: "How does the AI CV builder work?" }).getAttribute("aria-expanded")) === "false",
    "FAQ previous item collapses",
  );

  await page.getByRole("button", { name: /Yearly/ }).click();
  check(await page.getByText("Billed $60 per year").isVisible(), "pricing yearly toggle updates prices");
  check(await page.getByText("Save up to").first().isVisible(), "pricing shows yearly saving");

  // ---- Phase 4: template library ----
  await page.goto(url("/templates"));
  await page.waitForTimeout(200);
  check(await page.getByRole("heading", { name: "Choose Your Perfect CV Design" }).isVisible(), "library: heading");
  check(await page.getByText("Explore professionally designed templates and create a CV that gets noticed.").isVisible(), "library: subtitle");
  const total = await page.locator("article").count();
  check(total === 36, `library: shows all 36 active templates (got ${total})`);
  const freeBadges = await page.locator("article").getByText("Free", { exact: true }).count();
  const premiumBadges = await page.locator("article").getByText("Premium", { exact: true }).count();
  check(freeBadges === 14 && premiumBadges === 22, `library: 14 Free / 22 Premium labels (got ${freeBadges}/${premiumBadges})`);
  const cats = ["Professional", "Modern", "Minimal", "Executive", "Creative", "Corporate", "Student & Graduate", "Experienced Professional", "Technology & IT", "Academic"];
  for (const cat of cats) {
    await page.getByRole("group", { name: "Category" }).getByRole("button", { name: new RegExp("^" + cat.replace(/[&]/g, "\\&")) }).click();
    const n = await page.locator("article").count();
    const wrong = await page.locator("article").evaluateAll((els, c) => els.filter((e) => !e.textContent.includes(c)).length, cat);
    check(n >= 2 && wrong === 0, `library: category "${cat}" filters (${n})`);
  }
  await page.getByRole("group", { name: "Category" }).getByRole("button", { name: /^All/ }).click();
  await page.getByPlaceholder("Search templates by name…").fill("aur");
  check((await page.locator("article").count()) === 1 && (await page.locator("article h3").first().textContent()) === "Aurora", "library: search by name");
  await page.getByPlaceholder("Search templates by name…").fill("zzz");
  check(await page.getByText("No templates match").isVisible(), "library: empty state");
  await page.getByRole("button", { name: "Clear Filters" }).click();
  check((await page.locator("article").count()) === 36, "library: clear filters restores all");
  await page.getByRole("button", { name: /^Filters/ }).click();
  const filtersPanel = page.locator("#library-filters");
  await filtersPanel.getByRole("button", { name: "Free", exact: true }).click();
  const freeOnly = await page.locator("article").count();
  check(freeOnly === 14 && (await page.locator("article").getByText("Premium", { exact: true }).count()) === 0, `library: access filter Free (${freeOnly})`);
  await filtersPanel.getByRole("button", { name: "Free", exact: true }).click();
  await filtersPanel.getByRole("button", { name: /Red color themes|Pink color themes|Purple color themes/ }).first().click();
  const colored = await page.locator("article").count();
  check(colored > 0 && colored < 36, `library: color filter narrows results (${colored})`);
  await page.getByRole("button", { name: "Clear all" }).click();
  await page.locator("select").selectOption("newest");
  const firstNewest = await page.locator("article h3").first().textContent();
  check(["Scholarly", "Faculty", "Terminal", "Chronicle"].includes(firstNewest), `library: newest sort puts newest first (${firstNewest})`);
  await page.locator("select").selectOption("popular");
  check((await page.locator("article h3").first().textContent()) === "Galaxy", "library: popular sort uses selection counts");
  // all previews render with content
  const emptyPreviews = await page.locator("article").evaluateAll((els) => els.filter((e) => (e.querySelector("[style*='aspect']") || e).textContent.trim().length < 80).length);
  check(emptyPreviews === 0, "library: all 36 thumbnails render CV content");
  // visitor selecting a free template → sign-in prompt that keeps the template
  await page.getByRole("button", { name: "Select Heritage" }).click();
  const dlg = page.getByRole("dialog");
  check(await dlg.getByText("Save Heritage to your account").isVisible(), "library: visitor sees sign-in prompt");
  check((await dlg.getByRole("link", { name: /Create Free Account/ }).getAttribute("href")) === "/register?template=heritage", "library: sign-up keeps chosen template");
  check((await dlg.getByRole("link", { name: /Log In/ }).getAttribute("href")) === "/login?next=" + encodeURIComponent("/templates/heritage?intent=select"), "library: login returns to the template");
  await page.screenshot({ path: path.join(SHOTS, "p4-visitor-prompt.png") });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Select Galaxy" }).click();
  check(await page.getByRole("dialog").getByText("Galaxy is a Premium template").isVisible(), "library: visitor picking premium sees premium prompt");
  check(await page.getByRole("dialog").getByText(/Upgrade to Premium to use every premium template/).isVisible(), "library: premium prompt explains the upgrade (nothing charged without checkout)");
  await page.keyboard.press("Escape");

  // free signed-in user
  await page.goto(url("/templates", "as=free"));
  await page.waitForTimeout(150);
  check(await page.locator("article").filter({ hasText: "Aurora" }).getByText("Selected").first().isVisible(), "library: saved selection shows as Selected");
  await page.locator("select").selectOption("recommended");
  check((await page.locator("article").first().locator("h3").locator("xpath=../following-sibling::p[1]").textContent()) === "Modern", "library: recommended puts onboarding style first");
  await page.getByRole("button", { name: "Select Galaxy" }).click();
  check(await page.getByRole("dialog").getByText("Galaxy is a Premium template").isVisible(), "library: free user picking premium gets upgrade prompt");
  check((await page.getByRole("dialog").getByRole("link", { name: /Create a Free Account/ }).count()) === 0, "library: signed-in premium prompt has no sign-up button");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Select Heritage" }).click();
  await page.waitForTimeout(500);
  check(await page.getByText("Heritage selected.").first().isVisible(), "library: free user selects free template (toast)");
  check(await page.locator("article").filter({ hasText: "Heritage" }).getByText("Selected").first().isVisible(), "library: card switches to Selected");

  // premium user can select premium
  await page.goto(url("/templates", "as=premium"));
  await page.getByRole("button", { name: "Select Galaxy" }).click();
  await page.waitForTimeout(500);
  check(await page.getByText("Galaxy selected.").first().isVisible(), "library: premium user selects premium template");

  // ---- Phase 4: template preview page ----
  await page.goto(url("/templates/meridian"));
  await page.waitForTimeout(200);
  check(await page.getByRole("heading", { name: "Meridian", level: 1 }).isVisible(), "detail: shows template name");
  check(await page.getByText("Demo content", { exact: true }).isVisible(), "detail: demo content label");
  check(await page.getByText("Free template", { exact: true }).isVisible(), "detail: access info");
  const tsBefore = await page.locator("[style*='--ts']").first().getAttribute("style");
  await page.getByRole("button", { name: "Large" }).click();
  const after = await page.locator("[style*='--ts']").first().getAttribute("style");
  check(tsBefore !== after && /--ts:\s*1\.1/.test(after), "detail: text size changes preview");
  const fontBtn = page.getByRole("button", { name: /Elegant/ }).first();
  await fontBtn.click();
  check((await fontBtn.getAttribute("aria-pressed")) === "true", "detail: font choice applies");
  await page.screenshot({ path: path.join(SHOTS, "p4-detail-" + (page.viewportSize().width < 600 ? "mobile" : "desktop") + ".png"), fullPage: false });
  // photo-free template hides photo controls
  await page.goto(url("/templates/standard"));
  check((await page.getByRole("button", { name: "No photo" }).count()) === 0 && (await page.getByText(/photo-free by design/).isVisible()), "detail: no photo controls for photo-free template");
  await page.goto(url("/templates/aurora"));
  check((await page.getByRole("button", { name: "No photo" }).count()) === 1, "detail: photo controls for photo template");
  await page.goto(url("/templates/aurora", "as=free&intent=select&noselection=1"));
  check(await page.getByText(/You chose Aurora before signing in/).isVisible(), "detail: post-login confirm banner");
  await page.getByRole("button", { name: "Confirm Aurora" }).click();
  await page.waitForTimeout(500);
  check(await page.getByText("Aurora selected.").first().isVisible(), "detail: confirm saves selection");
  await page.goto(url("/templates/no-such-template"));
  check(await page.getByText(/not found|doesn.t exist|404/i).first().isVisible(), "detail: unknown slug shows not found");

  // ---- Phase 4: builder premium gate ----
  await page.goto(url("/builder", "template=galaxy&accent=%23be123c&font=elegant&size=1.1"));
  await page.waitForTimeout(400);
  check(await page.getByText(/Premium template:/).isVisible(), "builder: premium note on mobile editor for free plan");
  await page.locator("#download-pdf").click();
  check(await page.getByRole("alertdialog").getByText("Download needs Premium").isVisible(), "builder: PDF download gated with upgrade prompt");
  await page.keyboard.press("Escape");
  check(/--ts:\s*1[;"]?/.test((await page.locator("[style*='--ts']").first().getAttribute("style")) ?? "") && !/--ts:\s*1\.1/.test((await page.locator("[style*='--ts']").first().getAttribute("style")) ?? ""), "builder: Free plan keeps standard text size (basic customization)");
  await page.goto(url("/builder", "template=galaxy&as=premium&accent=%23be123c&font=elegant&size=1.1"));
  await page.waitForTimeout(300);
  check((await page.getByText(/Premium template:/).count()) === 0, "builder: premium plan has no gate");
  check(/--ts:\s*1\.1/.test((await page.locator("[style*='--ts']").first().getAttribute("style")) ?? ""), "builder: Premium gets the size chosen on the preview page");

  // ---- Phase 4: dashboard ----
  await page.goto(url("/dashboard"));
  check(await page.getByRole("link", { name: /Browse Templates/ }).first().isVisible(), "dashboard: Browse Templates button");
  check((await page.getByRole("link", { name: /Browse Templates/ }).first().getAttribute("href")) === "/templates", "dashboard: Browse Templates goes to library");
  check(await page.getByRole("heading", { name: "Your template" }).isVisible() && (await page.getByText("Aurora").first().isVisible()), "dashboard: shows saved template");
  check(await page.getByRole("button", { name: /Start a CV/ }).isVisible(), "dashboard: 'Start a CV' with the saved template");
  await page.goto(url("/dashboard", "noselection=1"));
  check(await page.getByText(/haven.t chosen a template yet/).isVisible(), "dashboard: empty template state");

  // ---- Auth screens (server actions replaced by UI stand-ins; real ones tested in servertest) ----
  await page.goto(url("/register", "template=aurora&plan=premium"));
  check(await page.getByText("Template: Aurora").isVisible(), "register shows selected template");
  check(await page.getByText("Plan: Premium").isVisible(), "register shows selected plan");
  await page.getByRole("button", { name: "Create My Account" }).click();
  check((await page.locator("[aria-invalid=true]").count()) >= 4, "register: client validation highlights empty fields");
  await page.screenshot({ path: path.join(SHOTS, "a-register-errors.png"), fullPage: true });
  await page.getByLabel("Password", { exact: true }).fill("abc");
  check((await page.getByText("(done)").count()) === 1, "register: password checklist updates live (1 rule met)");
  await page.getByLabel("Password", { exact: true }).fill("Str0ng!Pass");
  check((await page.getByText("(done)").count()) === 5 && (await page.getByText("Strong").isVisible()), "register: strong password meets all 5 rules");
  await page.getByRole("button", { name: "Show password" }).first().click();
  check((await page.getByLabel("Password", { exact: true }).getAttribute("type")) === "text", "register: show-password toggle works");
  await page.getByLabel("Full name").fill("Ayesha Khan");
  await page.getByLabel("Email address").fill("taken@example.com");
  await page.getByLabel("Confirm password").fill("Str0ng!Pass");
  await page.getByLabel("Country").selectOption("Pakistan");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create My Account" }).click();
  await page.getByText("An account with this email already exists.", { exact: false }).first().waitFor();
  check(await page.getByRole("link", { name: "Reset password" }).isVisible(), "register: duplicate email shows log-in / reset options");
  await page.getByLabel("Email address").fill("ayesha@example.com");
  await page.getByLabel("Password", { exact: true }).fill("Str0ng!Pass");
  await page.getByLabel("Confirm password").fill("Str0ng!Pass");
  await page.getByRole("button", { name: "Create My Account" }).click();
  await page.waitForURL(/verify-email/);
  check(await page.getByText("Check your inbox").isVisible() && (await page.getByText("ayesha@example.com").isVisible()), "register: success → 'check your inbox' screen");
  await page.screenshot({ path: path.join(SHOTS, "a-verify.png"), fullPage: true });
  await page.getByRole("button", { name: "Resend Verification Email" }).click();
  await page.getByText("a new link is on its way").first().waitFor();
  check(true, "verify-email: resend shows confirmation");

  await page.goto(url("/login"));
  await page.getByLabel("Email").fill("bad-email");
  await page.getByRole("button", { name: "Log In" }).click();
  check(await page.getByText("Please enter a valid email address.").isVisible(), "login validates email");
  await page.getByLabel("Email").fill("ayesha@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong");
  await page.getByRole("button", { name: "Log In" }).click();
  await page.getByText("Incorrect email or password.").waitFor();
  check(true, "login: wrong password shows an error");
  await page.getByLabel("Email").fill("unverified@example.com");
  await page.getByRole("button", { name: "Log In" }).click();
  await page.getByRole("link", { name: "Resend verification email" }).waitFor();
  check(true, "login: unverified account gets a resend link");
  check(await page.getByText("Google sign-in requires configuration").isVisible() && (await page.getByRole("button", { name: "Continue with Google" }).isDisabled()), "login: Google button clearly disabled until configured");
  await page.screenshot({ path: path.join(SHOTS, "a-login.png"), fullPage: true });
  await page.getByLabel("Email").fill("ayesha@example.com");
  await page.getByLabel("Password", { exact: true }).fill("Str0ng!Pass");
  await page.getByRole("button", { name: "Log In" }).click();
  await page.waitForURL(/dashboard/);
  check(await page.getByText("Welcome back,").isVisible(), "login: success → dashboard");

  await page.goto(url("/forgot-password"));
  await page.getByLabel("Email").fill("anyone@example.com");
  await page.getByRole("button", { name: "Send Reset Link" }).click();
  await page.getByText("If an account exists for that email").waitFor();
  check(true, "forgot password: neutral message (doesn't reveal accounts)");
  await page.goto(url("/reset-password"));
  await page.getByLabel("New password", { exact: true }).fill("N3w!Password");
  await page.getByLabel("Confirm new password").fill("Different1!");
  await page.getByRole("button", { name: "Save New Password" }).click();
  check(await page.getByText("Passwords do not match.").isVisible(), "reset password: mismatch caught");

  // ---- Onboarding ----
  await page.goto(url("/onboarding"));
  await page.getByRole("button", { name: "Let's go" }).click();
  await page.getByText("Fresh Graduate").click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Software Engineer" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.screenshot({ path: path.join(SHOTS, "a-onboarding-style.png") });
  await page.locator("label", { hasText: "Corporate" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  check(await page.getByText("You're all set!").isVisible() && (await page.getByText("Software Engineer").isVisible()), "onboarding: summary shows answers");
  await page.getByRole("button", { name: "Open My Dashboard" }).click();
  await page.waitForURL(/dashboard/);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("__onboarding") || "{}"));
  check(saved.careerLevel === "fresh_graduate" && saved.targetJobTitle === "Software Engineer" && saved.cvStyle === "corporate", "onboarding: answers submitted to the server action");
  await page.goto(url("/onboarding"));
  await page.getByRole("button", { name: "Let's go" }).click();
  await page.getByRole("button", { name: "Skip question" }).click();
  await page.getByRole("button", { name: "Skip question" }).click();
  await page.getByRole("button", { name: "Skip question" }).click();
  await page.getByRole("button", { name: "Open My Dashboard" }).click();
  await page.waitForURL(/dashboard/);
  const skipped = await page.evaluate(() => JSON.parse(localStorage.getItem("__onboarding") || "{}"));
  check(skipped.careerLevel === "" && skipped.cvStyle === "", "onboarding: every question can be skipped");

  // ---- Dashboard (mobile) ----
  await page.goto(url("/dashboard"));
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  check(await page.getByText("You haven't created a CV yet.").isVisible(), "dashboard: empty state for new users");
  check(await page.getByText("Free", { exact: true }).first().isVisible(), "dashboard: subscription card shows Free plan");
  await page.getByRole("button", { name: "Open navigation" }).click();
  const drawer = page.getByRole("dialog", { name: "Navigation" });
  check(await drawer.getByRole("link", { name: /Account Settings/ }).isVisible() && (await drawer.getByRole("button", { name: "Log out" }).isVisible()), "dashboard: mobile drawer has full navigation + logout");
  await page.screenshot({ path: path.join(SHOTS, "d-mobile-drawer.png") });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Open profile menu" }).click();
  const menu = page.getByRole("menu");
  check((await menu.getByRole("menuitem").count()) === 5, "profile menu: My Profile, Settings, Subscription, Help, Logout");
  await page.screenshot({ path: path.join(SHOTS, "d-mobile-menu.png") });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Import Existing Resume/ }).click();
  check(await page.getByRole("alertdialog").getByText("Resume import is coming soon").isVisible(), "quick action: import explains coming-soon state");
  await page.keyboard.press("Escape");

  // a CV made in the quick editor (browser only) is offered for moving into the account
  await page.goto(url("/builder"));
  await page.waitForTimeout(400);
  await page.goto(url("/dashboard"));
  check(await page.getByText("You haven't created a CV yet.").isVisible(), "dashboard: empty CV state (browser draft is not shown as an account CV)");
  await page.screenshot({ path: path.join(SHOTS, "d-mobile-overview.png"), fullPage: true });
  await page.goto(url("/dashboard/resumes"));
  check(await page.getByText("A CV is saved in this browser").isVisible(), "My CVs: browser draft can be moved to the account");
  await page.getByRole("button", { name: "Not now" }).click();
  check((await page.getByText("A CV is saved in this browser").count()) === 0, "My CVs: 'Not now' hides the offer");

  // templates bookmarks
  await page.goto(url("/dashboard/templates"));
  const bm = page.getByRole("button", { name: "Save Aurora" });
  await bm.click();
  check((await page.getByRole("button", { name: /Remove Aurora from saved/ }).getAttribute("aria-pressed")) === "true", "templates: bookmark toggles instantly");
  await page.getByText("aurora saved.").waitFor();
  check(true, "templates: save confirmation toast");
  await page.getByRole("button", { name: /^Saved/ }).click();
  check((await page.locator("ul > li").filter({ has: page.getByRole("button", { name: /Remove .* from saved/ }) }).count()) === 2, "templates: Saved tab lists bookmarked templates");
  await page.goto(url("/dashboard/templates"));
  check((await page.getByText("Premium", { exact: true }).count()) === 22, "dashboard templates: premium labels");
  await page.getByRole("button", { name: "Select Noir" }).click();
  check(await page.getByRole("dialog").getByText("Noir is a Premium template").isVisible(), "dashboard templates: premium select prompts upgrade");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Select Mono" }).click();
  await page.waitForTimeout(500);
  check((await page.getByRole("button", { name: "Select Mono" }).textContent()).includes("Selected"), "dashboard templates: select free template");

  // settings
  await page.goto(url("/dashboard/settings"));
  await page.getByLabel("Current password").fill("nope");
  await page.getByLabel("New password", { exact: true }).fill("An0ther!Pass");
  await page.getByLabel("Confirm new password").fill("An0ther!Pass");
  await page.getByRole("button", { name: "Update Password" }).click();
  await page.getByText("Current password is incorrect.").waitFor();
  check(true, "settings: wrong current password is reported");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await page.getByText("Profile saved.").waitFor();
  check(true, "settings: profile save shows success toast");
  await page.getByRole("button", { name: /Delete account/ }).click();
  await page.getByRole("button", { name: "Delete My Account" }).click();
  check(await page.getByText("Type DELETE to confirm.").first().isVisible(), "settings: account deletion blocked until DELETE is typed");
  await page.getByLabel('Type "DELETE" to confirm').fill("DELETE");
  await page.screenshot({ path: path.join(SHOTS, "d-delete-dialog.png") });
  await page.getByRole("button", { name: "Cancel" }).click();
  check((await page.getByRole("alertdialog").count()) === 0, "settings: delete can be cancelled safely");

  // ---- Phase 5: CVs saved to the account ---------------------------------
  {
    for (const [vpName, vp] of [["mobile", viewports.mobile], ["desktop", viewports.desktop]]) {
      const cctx = await browser.newContext({ ...vp, reducedMotion: "reduce" });
      const c = await cctx.newPage();
      const cerr = [];
      c.on("pageerror", (err) => cerr.push(err.message));
      const tag = `[${vpName}] `;
      await c.goto(url("/dashboard/resumes"));
      await c.waitForTimeout(200);
      check(await c.getByText("You haven't created a CV yet.").isVisible(), tag + "My CVs: empty state");
      check((await c.getByTestId("cv-quota").textContent()).includes("0 of 1"), tag + "My CVs: shows Free plan quota");
      await c.getByRole("button", { name: "Create Your First CV" }).click();
      const dlg = c.getByRole("alertdialog");
      check(await dlg.getByText("Your selected template").isVisible() && (await dlg.getByText("Aurora", { exact: true }).isVisible()), tag + "New CV: uses the template selected in Phase 4");
      await dlg.getByText("Only my details").click();
      await dlg.getByRole("button", { name: "Create CV" }).click();
      await c.waitForURL(/page=%2Feditor%2F/);
      await c.waitForTimeout(300);
      const status = c.locator("[data-save-status]");
      check((await status.getAttribute("data-save-status")) === "saved" && /Saved to your account/.test(await status.textContent()), tag + "editor: opens a saved account CV");
      if (vpName === "mobile") check(await c.getByText("Personal details").isVisible(), tag + "editor: content tab visible on phone");
      const undo = c.getByRole("button", { name: "Undo" });
      check(await undo.isDisabled(), tag + "editor: Undo disabled before any change");
      await c.getByLabel("Full name").fill("Ayesha K. Malik");
      await c.waitForTimeout(100);
      check(["unsaved", "saving"].includes(await status.getAttribute("data-save-status")), tag + "editor: shows unsaved/saving right after typing");
      await c.waitForFunction(() => document.querySelector("[data-save-status]")?.getAttribute("data-save-status") === "saved", null, { timeout: 5000 });
      let rows = await c.evaluate(() => JSON.parse(localStorage.getItem("__harness_cloud_resumes")));
      check(rows[0].doc.data.name === "Ayesha K. Malik" && rows[0].version === 2, tag + "editor: autosave stores the change (version 2)");
      // typing is one undo step
      await undo.click();
      check((await c.getByLabel("Full name").inputValue()) === "Ayesha Khan", tag + "editor: Undo restores the previous text in one step");
      await c.getByRole("button", { name: "Redo" }).click();
      check((await c.getByLabel("Full name").inputValue()) === "Ayesha K. Malik", tag + "editor: Redo re-applies it");
      await c.waitForTimeout(1600);
      // title rename in header
      await c.locator("#cv-title").fill("Ayesha — Frontend");
      await c.waitForFunction(() => JSON.parse(localStorage.getItem("__harness_cloud_resumes"))[0].title === "Ayesha — Frontend", null, { timeout: 5000 });
      check(true, tag + "editor: CV name saves from the header");
      // failed save → retry automatically
      await c.evaluate(() => localStorage.setItem("__harness_fail_saves", "1"));
      await c.getByLabel("Job title").fill("Senior Frontend Developer");
      await c.waitForFunction(() => document.querySelector("[data-save-status]")?.getAttribute("data-save-status") === "error", null, { timeout: 5000 });
      check(await c.getByRole("button", { name: "Retry" }).isVisible(), tag + "editor: failed save shows Retry");
      await c.waitForFunction(() => document.querySelector("[data-save-status]")?.getAttribute("data-save-status") === "saved", null, { timeout: 8000 });
      rows = await c.evaluate(() => JSON.parse(localStorage.getItem("__harness_cloud_resumes")));
      check(rows[0].doc.data.title === "Senior Frontend Developer", tag + "editor: retries automatically and saves");
      // conflict: another device saved meanwhile
      await c.evaluate(() => { const r = JSON.parse(localStorage.getItem("__harness_cloud_resumes")); r[0].version += 5; r[0].title = "Edited on laptop"; localStorage.setItem("__harness_cloud_resumes", JSON.stringify(r)); });
      await c.getByLabel("Phone").fill("+92 300 1234567");
      await c.waitForFunction(() => document.querySelector("[data-save-status]")?.getAttribute("data-save-status") === "conflict", null, { timeout: 5000 });
      check(await c.getByRole("alert").filter({ hasText: "changed in another tab or device" }).isVisible(), tag + "editor: conflict detected, nothing overwritten");
      rows = await c.evaluate(() => JSON.parse(localStorage.getItem("__harness_cloud_resumes")));
      check(rows[0].title === "Edited on laptop", tag + "editor: other device's copy untouched until the user chooses");
      if (vpName === "mobile") await c.screenshot({ path: path.join(SHOTS, "p5-conflict-mobile.png") });
      await c.getByRole("button", { name: "Keep my version" }).click();
      await c.waitForFunction(() => document.querySelector("[data-save-status]")?.getAttribute("data-save-status") === "saved", null, { timeout: 5000 });
      rows = await c.evaluate(() => JSON.parse(localStorage.getItem("__harness_cloud_resumes")));
      check(rows[0].doc.data.phone === "+92 300 1234567" && rows[0].title === "Ayesha — Frontend", tag + "editor: 'Keep my version' saves the user's copy");
      // load other version path
      await c.evaluate(() => { const r = JSON.parse(localStorage.getItem("__harness_cloud_resumes")); r[0].version += 1; r[0].doc.data.phone = "+44 111"; localStorage.setItem("__harness_cloud_resumes", JSON.stringify(r)); });
      await c.getByLabel("Location").fill("Lahore");
      await c.waitForFunction(() => document.querySelector("[data-save-status]")?.getAttribute("data-save-status") === "conflict", null, { timeout: 5000 });
      await c.getByRole("button", { name: "Load the other version" }).click();
      await c.waitForFunction(() => document.querySelector("[data-save-status]")?.getAttribute("data-save-status") === "saved", null, { timeout: 5000 });
      check((await c.getByLabel("Phone").inputValue()) === "+44 111", tag + "editor: 'Load the other version' shows the latest copy");
      // photo upload
      await c.locator("input[type=file]").setInputFiles(path.join(__dirname, "photo.png"));
      await c.waitForFunction(() => JSON.parse(localStorage.getItem("__harness_cloud_resumes"))[0].doc.data.photo.includes("/resume-photos/"), null, { timeout: 6000 });
      check(true, tag + "editor: photo uploads and is saved as an account photo URL");
      // no horizontal overflow
      check(await c.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), tag + "editor: no horizontal overflow");
      if (vpName === "mobile") await c.screenshot({ path: path.join(SHOTS, "p5-editor-mobile.png") });
      else await c.screenshot({ path: path.join(SHOTS, "p5-editor-desktop.png") });

      // list: rename, duplicate, limit, delete
      await c.goto(url("/dashboard/resumes"));
      await c.waitForTimeout(200);
      check((await c.locator("ul > li h3").count()) === 1 && (await c.locator("ul > li h3").first().textContent()) === "Ayesha — Frontend", tag + "My CVs: lists the saved CV");
      await c.getByRole("button", { name: /More actions for/ }).first().click();
      await c.getByRole("menuitem", { name: "Rename" }).click();
      await c.getByRole("alertdialog").getByRole("textbox").fill("Main CV");
      await c.getByRole("alertdialog").getByRole("button", { name: "Save Name" }).click();
      await c.waitForTimeout(700);
      check((await c.locator("ul > li h3").first().textContent()) === "Main CV", tag + "My CVs: rename");
      // Free plan keeps 1 CV
      check((await c.getByTestId("cv-quota").textContent()).includes("1 of 1") && (await c.getByText(/reached the Free plan.s limit of 1 CV/).isVisible()), tag + "My CVs: Free plan = 1 CV (limit message)");
      await c.getByRole("button", { name: "New CV" }).click({ force: true });
      check((await c.getByRole("alertdialog").count()) === 0 && (await c.getByText(/used all 1 CV/).isVisible()), tag + "My CVs: New CV blocked on Free (explains why)");
      await c.getByRole("button", { name: /More actions for/ }).first().click();
      await c.getByRole("menuitem", { name: "Duplicate" }).click();
      check(await c.getByText(/Free plan keeps 1 CV/).first().isVisible(), tag + "My CVs: duplicate blocked on Free (explains why)");
      if (vpName === "mobile") await c.screenshot({ path: path.join(SHOTS, "p5-list-mobile.png"), fullPage: true });
      // Premium: unlimited
      await c.goto(url("/dashboard/resumes", "as=premium"));
      await c.waitForTimeout(200);
      check((await c.getByTestId("cv-quota").textContent()).includes("unlimited"), tag + "My CVs: Premium shows unlimited");
      await c.getByRole("button", { name: /More actions for/ }).first().click();
      await c.getByRole("menuitem", { name: "Duplicate" }).click();
      await c.waitForTimeout(700);
      check((await c.locator("ul > li h3").count()) === 2 && (await c.getByText("Copy of Main CV").isVisible()), tag + "My CVs: duplicate (Premium)");
      await c.getByRole("button", { name: /More actions for Copy of Main CV/ }).click();
      await c.getByRole("menuitem", { name: "Delete" }).click();
      await c.getByRole("alertdialog").getByRole("button", { name: "Delete CV" }).click();
      await c.waitForTimeout(700);
      check((await c.locator("ul > li h3").count()) === 1 && !(await c.getByText("Copy of Main CV").isVisible()), tag + "My CVs: delete after confirmation");
      check(await c.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), tag + "My CVs: no horizontal overflow");
      // dashboard home shows the CV + real count + plan card
      await c.goto(url("/dashboard"));
      await c.waitForTimeout(200);
      check(await c.getByRole("heading", { name: "My recent CVs" }).isVisible() && (await c.getByText("Main CV").first().isVisible()), tag + "dashboard: recent CVs");
      check((await c.locator("section[aria-label=Statistics] p", { hasText: /^My CVs$/ }).locator("xpath=preceding-sibling::p[1]").textContent()) === "1", tag + "dashboard: CV count stat shows the real number");
      check((await c.getByTestId("downloads-left").textContent()).includes("of 3 left") && (await c.getByText("$0").first().isVisible()), tag + "dashboard: Free plan card shows $0 and PDF downloads left");
      check((await c.getByText(/AI credit/i).count()) === 0, tag + "dashboard: no AI credits anywhere");
      // browser CV import (Premium, since Free already has its 1 CV)
      await c.evaluate(() => localStorage.setItem("resumenest.resume.v1", JSON.stringify({ version: 1, design: { templateSlug: "mono", accent: "#111827", pairing: "clean", photoShape: "circle", showPhoto: false, textScale: 1 }, data: { photo: "", name: "Guest Person", title: "Designer", email: "g@example.com", phone: "", location: "", summary: "", experience: [], education: [], skills: ["Figma"], languages: [], certifications: [], projects: [] } })));
      await c.goto(url("/dashboard/resumes", "as=premium"));
      await c.waitForTimeout(200);
      check(await c.getByText("A CV is saved in this browser").isVisible(), tag + "My CVs: offers to move the browser CV into the account");
      await c.getByRole("button", { name: "Save to Account" }).click();
      await c.waitForTimeout(900);
      check(await c.getByText("Guest Person CV").isVisible() && !(await c.getByText("A CV is saved in this browser").isVisible()), tag + "My CVs: browser CV moved into the account (offer disappears)");
      check(cerr.length === 0, tag + `Phase 5 flows: no page errors ${cerr.join(" | ")}`);
      await cctx.close();
    }
  }

  // ---- Phase 6: AI tools ----------------------------------------------------
  for (const [vpName, vp] of [["mobile", viewports.mobile], ["desktop", viewports.desktop]]) {
    const actx = await browser.newContext({ ...vp, reducedMotion: "reduce" });
    const c = await actx.newPage();
    const aerr = [];
    c.on("pageerror", (err) => aerr.push(err.message));
    const tag = `[${vpName}] `;
    // a CV to work with
    await c.goto(url("/dashboard/resumes"));
    await c.getByRole("button", { name: "Create Your First CV" }).click();
    await c.getByRole("alertdialog").getByRole("button", { name: "Create CV" }).click();
    await c.waitForURL(/page=%2Feditor%2F/);
    const editorPath = decodeURIComponent(new URL(c.url()).searchParams.get("page"));
    await c.waitForTimeout(300);
    const summaryBox = c.getByLabel("Professional summary");
    const original = await summaryBox.inputValue();
    // Free plan → no AI, honest upgrade note
    check(await c.getByRole("button", { name: /Rewrite with AI/ }).getByText("Premium").isVisible(), tag + "AI editor: Free plan sees AI marked Premium");
    await c.getByRole("button", { name: /Rewrite with AI/ }).click();
    await c.waitForTimeout(300);
    check(await c.getByRole("alert").filter({ hasText: "AI writing is part of the Premium plan" }).getByRole("link", { name: "Upgrade" }).isVisible(), tag + "AI editor: Free plan gets an upgrade note (no AI call)");
    check((await summaryBox.inputValue()) === original, tag + "AI editor: nothing changed on Free");
    // Premium, but no key configured → honest message
    await c.goto(url(editorPath, "as=premium"));
    await c.waitForTimeout(300);
    await c.getByRole("button", { name: /Rewrite with AI/ }).click();
    await c.waitForTimeout(400);
    check(await c.getByRole("alert").filter({ hasText: "isn't switched on yet" }).isVisible(), tag + "AI editor: without a key it says AI isn't switched on");
    // Premium with AI
    await c.goto(url(editorPath, "as=premium&ai=on"));
    await c.waitForTimeout(300);
    await c.getByRole("button", { name: /Rewrite with AI/ }).click();
    const pick = c.getByRole("region", { name: "Pick a summary" });
    await pick.waitFor();
    check((await pick.locator("li").count()) === 3 && (await c.getByText(/credit/i).count()) === 0, tag + "AI summary: 3 options, no credits shown");
    check((await summaryBox.inputValue()) === original, tag + "AI summary: preview only until the user chooses");
    await pick.getByRole("button", { name: "Use this" }).first().click();
    check((await summaryBox.inputValue()) === "Summary option A about building fast web apps.", tag + "AI summary: 'Use this' applies it");
    if (vpName === "mobile") await c.screenshot({ path: path.join(SHOTS, "p6-editor-ai-mobile.png") });
    await c.getByRole("button", { name: "Undo" }).click();
    check((await summaryBox.inputValue()) === original, tag + "AI summary: Undo restores the old summary");
    // improve
    await c.getByRole("button", { name: "Improve with AI" }).first().click();
    await c.getByRole("button", { name: "Shorter" }).first().click();
    const sug = c.getByRole("region", { name: "Suggested wording" });
    await sug.waitFor();
    await sug.getByRole("button", { name: "Use this" }).click();
    check((await summaryBox.inputValue()) === "Shorter text.", tag + "AI improve: shorter version applied");
    // skills
    await c.getByRole("button", { name: /Suggest skills/ }).click();
    const sk = c.getByRole("region", { name: "Skills you may have" });
    await sk.waitFor();
    await sk.getByRole("button", { name: "+ Docker" }).click();
    check(await c.locator("[role=region][aria-label='Skills you may have']").getByText("+ Docker").count() === 0, tag + "AI skills: added skill leaves the suggestion list");
    check((await c.evaluate(() => JSON.stringify(document.body.innerText))).includes("Docker"), tag + "AI skills: skill added to the CV");
    // bullets
    await c.getByRole("button", { name: /Write achievements/ }).first().click();
    const bl = c.getByRole("region", { name: "Suggested achievements" });
    await bl.waitFor();
    await bl.getByRole("button", { name: "Replace achievements" }).click();
    check((await c.getByLabel("Achievement 1").first().inputValue()) === "Built a design system used by [number] teams", tag + "AI achievements: replace list, [placeholders] kept for the user");
    check(await c.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), tag + "AI editor: no horizontal overflow");

    // ATS analyzer
    await c.goto(url("/dashboard/ats-analyzer", "as=premium&ai=on"));
    await c.waitForTimeout(300);
    check(await c.getByText("This AI tool is part of the Pro plan").isVisible(), tag + "ATS: AI review is Pro-only (Premium sees honest note)");
    await c.goto(url("/dashboard/ats-analyzer", "as=pro&ai=on"));
    await c.waitForTimeout(300);
    const score = Number(await c.getByTestId("ats-score").textContent());
    check(score >= 0 && score <= 100 && (await c.getByRole("heading", { name: "Checks" }).isVisible()), tag + `ATS: instant score (${score})`);
    check(await c.getByRole("button", { name: /Get AI Suggestions/ }).isDisabled(), tag + "ATS: AI review needs a job description");
    await c.getByLabel(/Job description/).fill("We are hiring a Frontend Developer with React, TypeScript and Kubernetes experience to build accessible user interfaces and improve web performance.");
    await c.waitForTimeout(200);
    check(await c.getByRole("heading", { name: /Job match: \d+%/ }).isVisible() && (await c.getByTestId("missing-keywords").getByText("kubernetes").isVisible()), tag + "ATS: job match % and missing keywords");
    await c.getByRole("button", { name: /Get AI Suggestions/ }).click();
    await c.getByText("Add measurable results").waitFor();
    check((await c.getByTestId("plan-chip").first().textContent()).includes("Pro"), tag + "ATS: Pro plan chip, AI review works");
    if (vpName === "mobile") await c.screenshot({ path: path.join(SHOTS, "p6-ats-mobile.png"), fullPage: true });
    check(await c.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), tag + "ATS: no horizontal overflow");

    // Cover letters
    await c.goto(url("/dashboard/cover-letters"));
    check(await c.getByText("This AI tool is part of the Pro plan").isVisible() && (await c.getByRole("button", { name: /Write with AI/ }).isDisabled()), tag + "cover letters: Free sees Pro note, AI disabled");
    check(await c.getByRole("button", { name: /Write one yourself/ }).isVisible(), tag + "cover letters: writing your own letter stays free");
    await c.goto(url("/dashboard/cover-letters", "as=pro"));
    check(await c.getByText("AI writing isn't switched on yet").isVisible() && (await c.getByRole("button", { name: /Write with AI/ }).isDisabled()), tag + "cover letters: Pro without a key → honest notice");
    await c.goto(url("/dashboard/cover-letters", "as=pro&ai=on"));
    await c.getByLabel("Job title").fill("Frontend Developer");
    await c.getByLabel("Company (optional)").fill("Acme");
    await c.getByRole("button", { name: /Write with AI/ }).click();
    await c.waitForTimeout(500);
    check((await c.getByLabel("Letter text").inputValue()).startsWith("Dear Hiring Manager"), tag + "cover letters: AI letter appears, editable");
    await c.getByLabel("Letter text").fill("Dear Acme team,\n\nEdited by me.\n\nAyesha");
    await c.getByRole("button", { name: "Save", exact: true }).click();
    await c.waitForTimeout(800);
    check(await c.getByText("Frontend Developer — Acme").first().isVisible(), tag + "cover letters: saved to the list");
    await c.getByRole("button", { name: /Delete Frontend Developer — Acme/ }).click();
    await c.getByRole("alertdialog").getByRole("button", { name: "Delete Letter" }).click();
    await c.waitForTimeout(800);
    check(await c.getByText("No saved cover letters yet.").isVisible(), tag + "cover letters: delete");
    check(await c.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), tag + "cover letters: no horizontal overflow");

    // AI resume generator
    await c.goto(url("/dashboard/ai-generator", "as=premium&ai=on"));
    check(await c.getByText("This AI tool is part of the Pro plan").isVisible() && (await c.getByRole("button", { name: /Generate My CV/ }).isDisabled()), tag + "AI generator: Pro-only");
    await c.goto(url("/dashboard/ai-generator", "as=pro&ai=on"));
    await c.getByLabel("Job you want").fill("Data Analyst");
    await c.getByLabel(/About you/).fill("short");
    await c.getByRole("button", { name: /Generate My CV/ }).click();
    check(await c.getByRole("alert").filter({ hasText: "Tell us a bit more" }).isVisible(), tag + "AI generator: too-short notes explained (no credits)");
    await c.getByLabel(/About you/).fill("BS Statistics, Punjab University 2024. Intern at BankCo 2025 making weekly Excel reports and SQL data cleaning. Skills Excel, SQL, Power BI.");
    await c.getByRole("button", { name: /Generate My CV/ }).click();
    await c.waitForURL(/page=%2Feditor%2F/, { timeout: 5000 });
    check(true, tag + "AI generator: creates a CV and opens it in the editor");
    check(aerr.length === 0, tag + `AI flows: no page errors ${aerr.join(" | ")}`);
    await actx.close();
  }
  // visitor in the quick editor
  {
    const vctx = await browser.newContext({ ...viewports.mobile });
    const v = await vctx.newPage();
    await v.goto(url("/builder", "ai=on"));
    await v.waitForTimeout(300);
    await v.getByRole("button", { name: /Rewrite with AI|Write with AI/ }).click();
    check(await v.getByRole("alert").filter({ hasText: "to use AI writing" }).getByRole("link", { name: "Log in" }).isVisible(), "AI: visitors are asked to log in");
    // visitors need a free account to download
    await v.locator("#download-pdf").click();
    await v.getByRole("alertdialog").waitFor();
    check(await v.getByRole("alertdialog").getByText("Create a free account to download").isVisible(), "PDF: visitors are asked to create a free account");
    await vctx.close();
  }
  // Free plan: 3 PDF downloads a month; Premium unlimited; Free gets basic customization
  {
    const dctx = await browser.newContext({ ...viewports.mobile });
    const d = await dctx.newPage();
    await d.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; window.dispatchEvent(new Event("afterprint")); }; });
    await d.goto(url("/builder", "as=free&template=heritage"));
    await d.waitForTimeout(300);
    for (let n = 0; n < 3; n += 1) { await d.locator("#download-pdf").click(); await d.waitForTimeout(400); }
    check((await d.evaluate(() => window.__printed)) === 3 && (await d.getByText("0 free PDF downloads left this month.").first().isVisible()), "PDF: Free plan downloads 3 times and is told what's left");
    await d.locator("#download-pdf").click();
    await d.waitForTimeout(400);
    check((await d.evaluate(() => window.__printed)) === 3 && (await d.getByRole("alertdialog").getByText("Monthly downloads used").isVisible()), "PDF: 4th download this month blocked with a clear message");
    await d.keyboard.press("Escape");
    check((await d.evaluate(() => document.querySelector(".print\\:block")?.children.length ?? 0)) === 0, "PDF: print copy only exists after an allowed download");
    await d.goto(url("/builder", "as=premium&template=heritage"));
    await d.waitForTimeout(300);
    for (let n = 0; n < 4; n += 1) { await d.locator("#download-pdf").click(); await d.waitForTimeout(300); }
    check((await d.evaluate(() => window.__printed)) === 4, "PDF: Premium downloads are unlimited");
    // basic customization on Free
    await d.goto(url("/builder", "as=free&template=heritage"));
    await d.waitForTimeout(400);
    await d.locator("nav[aria-label='Editor views']").getByRole("button", { name: "Design" }).click();
    check(await d.getByText("Free plan: basic customization").isVisible(), "design: Free plan explains basic customization");
    const lockedFont = d.getByRole("button", { name: /fonts \(Premium\)/ }).first();
    await lockedFont.click();
    check((await lockedFont.getAttribute("aria-pressed")) === "false", "design: Free plan can't pick other fonts (locked)");
    check((await d.getByRole("button", { name: "Large text (Premium)" }).count()) === 1, "design: text size locked on Free");
    await d.goto(url("/builder", "as=premium&template=heritage"));
    await d.waitForTimeout(400);
    await d.locator("nav[aria-label='Editor views']").getByRole("button", { name: "Design" }).click();
    check((await d.getByText("Free plan: basic customization").count()) === 0 && (await d.getByRole("button", { name: /\(Premium\)/ }).count()) === 0, "design: Premium has every option unlocked");
    await dctx.close();
  }

  // ---- Builder ----------------------------------------------------------
  const desk = await browser.newContext({ ...viewports.desktop, reducedMotion: "reduce" });
  const b = await desk.newPage();
  const berrors = [];
  b.on("pageerror", (err) => berrors.push(err.message));
  await b.goto(url("/builder", "template=noir"));
  await b.waitForTimeout(300);
  check(await b.getByText("Noir template").isVisible(), "builder opens the template from the link");
  // custom skill
  await b.getByPlaceholder("Type any skill, e.g. Graphic Design").fill("Video Editing");
  await b.getByRole("button", { name: "Add", exact: true }).first().click();
  check((await b.locator("section[aria-label='Resume preview']").getByText("Video Editing").count()) === 1, "custom skill appears on the resume");
  // photo upload
  await b.locator("input[type=file]").setInputFiles(path.join(__dirname, "photo.png"));
  await b.waitForTimeout(500);
  const src = await b.locator("section[aria-label='Resume preview'] img").first().getAttribute("src");
  check(Boolean(src && src.startsWith("data:image/jpeg")), "uploaded photo appears on the resume");
  // inline edit on the template
  const nameOnResume = b.locator("section[aria-label='Resume preview'] [contenteditable]", { hasText: "Omar Siddiqui" }).first();
  await nameOnResume.click();
  await b.keyboard.press("Control+A");
  await b.keyboard.type("Ayesha Khan");
  await b.keyboard.press("Enter");
  check(await b.getByLabel("Full name").inputValue() === "Ayesha Khan", "editing text on the resume updates the form");
  // inline add skill button on the template
  const before = await b.locator("section[aria-label='Resume preview']").getByText("New skill").count();
  await b.locator("section[aria-label='Resume preview']").getByRole("button", { name: "+ Skill" }).click();
  check((await b.locator("section[aria-label='Resume preview']").getByText("New skill").count()) === before + 1, "'+ Skill' on the template adds a skill");
  await b.screenshot({ path: path.join(SHOTS, "b-desktop.png") });
  // design tab
  await b.getByRole("button", { name: "Design", exact: true }).first().click();
  await b.getByRole("button", { name: "Bloom template" }).click();
  await b.getByRole("button", { name: /Elegant/ }).click();
  await b.screenshot({ path: path.join(SHOTS, "b-desktop-design.png") });
  check(await b.getByText("Bloom template").isVisible(), "switching template keeps working");
  // autosave survives reload
  await b.reload();
  await b.waitForTimeout(300);
  check(await b.locator("section[aria-label='Resume preview']").getByText("Ayesha Khan").count() >= 1, "resume is saved and restored after reload");
  // print layout
  await b.emulateMedia({ media: "print" });
  const printBox = await b.evaluate(() => {
    const el = [...document.querySelectorAll("div")].find((d) => d.className.includes("print:block"));
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), visible: getComputedStyle(el).display !== "none" };
  });
  check(printBox.visible && printBox.w > 780 && printBox.w < 800, `print view shows one A4 resume (${printBox.w}x${printBox.h})`);
  await b.pdf({ path: path.join(SHOTS, "resume.pdf"), format: "A4", printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
  check(berrors.length === 0, `builder has no page errors ${berrors.join(" | ")}`);
  await desk.close();

  // mobile builder
  const mob = await browser.newContext({ ...viewports.mobile, reducedMotion: "reduce" });
  const m = await mob.newPage();
  await m.goto(url("/builder", "template=prism"));
  await m.waitForTimeout(300);
  await m.screenshot({ path: path.join(SHOTS, "b-mobile-content.png") });
  await m.getByRole("button", { name: "Preview", exact: true }).click();
  await m.waitForTimeout(200);
  await m.screenshot({ path: path.join(SHOTS, "b-mobile-preview.png") });
  check(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "mobile builder preview has no horizontal overflow");
  await m.getByRole("button", { name: "Design", exact: true }).click();
  await m.screenshot({ path: path.join(SHOTS, "b-mobile-design.png"), fullPage: true });
  await mob.close();

  await browser.close();
  fs.writeFileSync(path.join(__dirname, "report.txt"), results.join("\n"));
  console.log(results.filter((r) => !r.startsWith("PASS")).join("\n"));
  console.log(`\n${results.filter((r) => r.startsWith("PASS")).length} passed, ${problems.length} failed`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
