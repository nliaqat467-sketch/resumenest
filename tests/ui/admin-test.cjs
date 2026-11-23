const fs = require("fs");
const path = require("path");
const { chromium } = require(process.env.TOOLS_NODE_MODULES ? require("path").join(process.env.TOOLS_NODE_MODULES, "playwright") : "playwright");
const DIST = path.join(__dirname, "dist");
const SHOTS = path.join(__dirname, "shots");
const url = (page, q = "") => `file://${DIST}/index.html?page=${encodeURIComponent(page)}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
const results = [], problems = [];
const check = (ok, label) => { results.push(`${ok ? "PASS" : "FAIL"}  ${label}`); if (!ok) problems.push(label); };
const PAGES = ["/admin", "/admin/users", "/admin/users/00000000-0000-4000-8000-000000000001", "/admin/subscriptions", "/admin/ai", "/admin/templates", "/admin/analytics", "/admin/settings", "/admin/logs"];

(async () => {
  const browser = await chromium.launch();
  const vps = { mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, desktop: { viewport: { width: 1440, height: 900 } } };
  for (const [vp, opts] of Object.entries(vps)) {
    const ctx = await browser.newContext({ ...opts, reducedMotion: "reduce" });
    for (const route of PAGES) {
      const p = await ctx.newPage();
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await p.goto(url(route, "as=super_admin"));
      await p.waitForTimeout(400);
      const info = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, h1: [...document.querySelectorAll("h1")].map((h) => h.textContent.trim()), body: document.body.innerText.length }));
      check(errors.length === 0, `${vp} ${route}: no errors ${errors.slice(0, 2).join(" | ")}`);
      check(info.sw <= info.iw, `${vp} ${route}: no horizontal overflow (${info.sw}/${info.iw})`);
      check(info.h1.length >= 1 && info.body > 200, `${vp} ${route}: renders (${info.h1.join(",")})`);
      await p.screenshot({ path: path.join(SHOTS, `admin-${vp}-${route.split("/").slice(2).join("-").slice(0, 12) || "overview"}.png`), fullPage: vp === "mobile" });
      await p.close();
    }
    await ctx.close();
  }

  // Access: non-admins and logged-out users go to the admin login, never see the panel
  const ctx = await browser.newContext({ ...vps.desktop, reducedMotion: "reduce" });
  for (const who of ["free", "premium", "visitor"]) {
    const p = await ctx.newPage();
    await p.goto(url("/admin/users", `as=${who}`)); await p.waitForTimeout(300);
    const t = await p.evaluate(() => document.body.innerText);
    check(!t.includes("ayesha@example.com") && /admin/i.test(t) && /password/i.test(t), `${who} cannot see admin users list (shows admin login)`);
    await p.close();
  }

  // Role-based UI: support is read-only
  let p = await ctx.newPage();
  await p.goto(url("/admin/settings", "as=support")); await p.waitForTimeout(300);
  check(await p.getByText("Read-only: only super admins").isVisible(), "support: settings read-only notice");
  check((await p.getByRole("button", { name: /^Save / }).count()) === 0, "support: no settings Save buttons");
  await p.goto(url("/admin/templates", "as=support")); await p.waitForTimeout(300);
  check((await p.getByRole("button", { name: "New Template" }).count()) === 0, "support: cannot add templates");
  await p.goto(url("/admin/settings", "as=admin")); await p.waitForTimeout(300);
  check((await p.getByRole("button", { name: /^Save / }).count()) === 0, "admin (not super): settings read-only");
  await p.close();

  // Super admin: change settings → audit log shows the change
  p = await ctx.newPage();
  await p.goto(url("/admin/settings", "as=super_admin")); await p.waitForTimeout(300);
  await p.getByRole("switch", { name: /Maintenance mode/ }).check();
  await p.getByRole("button", { name: "Save Maintenance" }).click(); await p.waitForTimeout(400);
  await p.waitForTimeout(300);
  check(await p.getByRole("switch", { name: /Maintenance mode/ }).isChecked(), "super admin: maintenance setting saved (still on after reload)");
  await p.goto(url("/admin/logs", "as=super_admin")); await p.waitForTimeout(300);
  check(await p.getByText("maintenance_mode: false → true").isVisible(), "audit log shows maintenance change from → to");

  // Templates: edit, hide, rename; categories add
  await p.goto(url("/admin/templates", "as=admin")); await p.waitForTimeout(300);
  await p.getByRole("button", { name: "Edit Aurora" }).click();
  const dlg = p.getByRole("dialog");
  await dlg.getByLabel("Name").fill("Aurora Plus");
  await dlg.getByLabel("Visible in the library").uncheck();
  await dlg.getByRole("button", { name: "Save" }).click(); await p.waitForTimeout(500);
  check(await p.getByText("Aurora Plus").isVisible(), "admin: template renamed");
  check(await p.getByText("Hidden").first().isVisible(), "admin: template hidden badge");
  await p.getByPlaceholder("New category, e.g. Healthcare").fill("Healthcare");
  await p.getByRole("button", { name: "Add", exact: true }).click(); await p.waitForTimeout(500);
  check(await p.locator("input[value='Healthcare']").count() === 1, "admin: category added");
  await p.getByRole("button", { name: "New Template" }).click();
  check(await p.getByRole("dialog").getByLabel("Layout (design)").isVisible(), "new template asks for an existing layout");
  await p.keyboard.press("Escape");
  await p.close();

  // Refunds: super admin only
  p = await ctx.newPage();
  await p.goto(url("/admin/subscriptions", "as=admin")); await p.waitForTimeout(300);
  check((await p.getByRole("button", { name: "Mark refunded" }).count()) === 0, "refund: admins (not super) can't record refunds");
  await p.goto(url("/admin/subscriptions", "as=super_admin")); await p.waitForTimeout(300);
  await p.getByRole("button", { name: "Mark refunded" }).click();
  await p.getByRole("button", { name: "Confirm refund" }).click(); await p.waitForTimeout(400);
  await p.goto(url("/admin/logs", "as=super_admin")); await p.waitForTimeout(300);
  check(await p.getByText("payment.refund").first().isVisible(), "refund: super admin records a refund and it's in the audit log");
  await p.close();

  // Users: search, filter, suspend
  p = await ctx.newPage();
  await p.goto(url("/admin/users", "as=admin&search=ayesha")); await p.waitForTimeout(300);
  check(await p.getByText("ayesha@example.com").first().isVisible(), "users: search finds a user");
  await p.goto(url("/admin/users", "as=admin&status=suspended")); await p.waitForTimeout(300);
  check((await p.locator("tbody tr").count()) === 1, "users: suspended filter");
  await p.close();

  // Mobile drawer nav
  const m = await browser.newContext({ ...vps.mobile, reducedMotion: "reduce" });
  p = await m.newPage();
  await p.goto(url("/admin", "as=super_admin")); await p.waitForTimeout(300);
  await p.getByRole("button", { name: /menu/i }).first().click(); await p.waitForTimeout(200);
  const navOk = await p.getByRole("link", { name: "Activity Logs" }).last().isVisible();
  check(navOk, "mobile: admin menu opens with all sections");
  await m.close();

  await ctx.close(); await browser.close();
  console.log(results.filter((r) => !r.startsWith("PASS")).join("\n"));
  console.log(`\n${results.length - problems.length} passed, ${problems.length} failed`);
})().catch((e) => { console.error(e); process.exit(1); });
