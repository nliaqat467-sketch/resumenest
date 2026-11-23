const path = require("path");
const { chromium } = require(process.env.TOOLS_NODE_MODULES ? require("path").join(process.env.TOOLS_NODE_MODULES, "playwright") : "playwright");
const DIST = path.join(__dirname, "dist");
const SHOTS = path.join(__dirname, "shots");
const url = (page, q = "") => `file://${DIST}/index.html?page=${encodeURIComponent(page)}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
const results = [], problems = [];
const check = (ok, label) => { results.push(`${ok ? "PASS" : "FAIL"}  ${label}`); if (!ok) problems.push(label); };
const PAGES = [
  ["/checkout", "gw=both"], ["/checkout", "gw=none"], ["/checkout", "billing=stripe&plan=pro"],
  ["/dashboard/billing", "billing=free"], ["/dashboard/billing", "billing=safepay"], ["/dashboard/billing", "billing=expiring"], ["/dashboard/billing", "billing=stripe"],
  ["/dashboard/billing", "billing=past_due"], ["/dashboard/billing", "billing=scheduled"], ["/dashboard/billing", "billing=cancelled"],
  ["/billing/return", "state=paid"], ["/billing/return", "state=pending"], ["/billing/return", "state=failed"], ["/billing/return", "state=canceled"], ["/invoices/detail", ""],
];
(async () => {
  const browser = await chromium.launch();
  const vps = { mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, desktop: { viewport: { width: 1440, height: 900 } } };
  for (const [vp, opts] of Object.entries(vps)) {
    const ctx = await browser.newContext({ ...opts, reducedMotion: "reduce" });
    for (const [route, q] of PAGES) {
      const p = await ctx.newPage(); const errors = [];
      p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await p.goto(url(route, q)); await p.waitForTimeout(350);
      const info = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, h1: document.querySelectorAll("h1").length, text: document.body.innerText }));
      const label = `${vp} ${route}?${q}`;
      check(errors.length === 0, `${label}: no errors ${errors.slice(0, 2).join(" | ")}`);
      check(info.sw <= info.iw, `${label}: no horizontal overflow (${info.sw}/${info.iw})`);
      check(info.h1 === 1, `${label}: one h1 (${info.h1})`);
      check(!/credit/i.test(info.text.replace(/credit card|credited|debit\/credit/gi, "")) && !/per day|daily limit|fair.use/i.test(info.text), `${label}: no AI credits or daily limits mentioned`);
      await p.screenshot({ path: path.join(SHOTS, `billing-${vp}-${route.split("/").pop()}-${q.replace(/[^a-z]+/gi, "-").slice(0, 20)}.png`), fullPage: vp === "mobile" });
      await p.close();
    }
    await ctx.close();
  }
  const ctx = await browser.newContext({ ...vps.mobile, reducedMotion: "reduce" });
  let p = await ctx.newPage();
  // Checkout: choose Pro yearly, pay in PKR
  await p.goto(url("/checkout", "plan=premium&gw=both")); await p.waitForTimeout(300);
  await p.locator("label", { hasText: "For serious career moves" }).click();
  await p.getByRole("radio", { name: /Yearly/ }).click();
  await p.getByRole("radio", { name: /Pakistani rupees/ }).click();
  const total = await p.locator("aside").innerText();
  check(/Rs 35,988/.test(total) && /Safepay \(PKR\)/.test(total), "checkout: Pro yearly in PKR = Rs 35,988 (12 × 2,999)");
  await p.getByRole("button", { name: /Pay Rs 35,988 securely/ }).click();
  await p.waitForTimeout(600);
  check(/Gateway page/.test(await p.locator("body").innerText()) && /provider=safepay/.test(p.url() + (await p.locator("body").innerText())), "checkout: Pay sends the customer to the gateway (server action)");
  // Stripe USD monthly default for Premium
  await p.goto(url("/checkout", "plan=premium&gw=both")); await p.waitForTimeout(300);
  check(/\$7/.test(await p.locator("aside").innerText()), "checkout: Premium monthly by card = $7");
  // No gateways → nothing can be charged
  await p.goto(url("/checkout", "gw=none")); await p.waitForTimeout(300);
  check(await p.getByText("Online payments aren't switched on yet").isVisible() && await p.getByRole("button", { name: /securely/ }).isDisabled(), "checkout: without gateways the Pay button is disabled (no fake payment)");
  // Already on auto-renewing Pro
  await p.goto(url("/checkout", "billing=stripe&plan=pro&gw=both")); await p.waitForTimeout(300);
  check(/already on Pro and it renews automatically/.test(await p.locator("aside").innerText()) && await p.getByRole("button", { name: /securely/ }).isDisabled(), "checkout: can't pay twice for the current auto-renewing plan");
  // Upgrade preview from Safepay Premium
  await p.goto(url("/checkout", "billing=safepay&plan=pro&pay=safepay&gw=both")); await p.waitForTimeout(300);
  check(/starts right away.*extra days/s.test(await p.locator("aside").innerText()), "checkout: upgrade explains bonus days");
  await p.goto(url("/checkout", "billing=stripe&plan=premium&gw=both")); await p.waitForTimeout(300);
  check(/You keep Pro until/.test(await p.locator("aside").innerText()), "checkout: downgrade explains it starts at period end");
  // Billing page
  await p.goto(url("/dashboard/billing", "billing=stripe")); await p.waitForTimeout(300);
  check(await p.getByText("Renews on").isVisible() && await p.getByText("17 December 2026").isVisible(), "billing: Stripe plan shows renewal date");
  await p.getByRole("button", { name: "Cancel Renewal" }).click();
  await p.getByRole("alertdialog").getByRole("button", { name: "Turn Off Renewal" }).click(); await p.waitForTimeout(500);
  check((await p.evaluate(() => sessionStorage.getItem("__billing_calls") ?? "")).includes('"cancel":true'), "billing: cancel renewal asks first, then calls the server");
  await p.goto(url("/dashboard/billing", "billing=past_due")); await p.waitForTimeout(300);
  check(await p.getByRole("alert").filter({ hasText: "renewal payment failed" }).isVisible(), "billing: failed payment warning with grace period");
  await p.goto(url("/dashboard/billing", "billing=expiring")); await p.waitForTimeout(300);
  check(await p.getByText(/ends in 3 days/).isVisible() && (await p.getByRole("link", { name: "Renew" }).getAttribute("href")).includes("pay=safepay"), "billing: Safepay plan ending soon shows Renew");
  await p.goto(url("/dashboard/billing", "billing=scheduled")); await p.waitForTimeout(300);
  check(await p.getByText(/Changing to/).isVisible(), "billing: scheduled downgrade shown");
  await p.goto(url("/dashboard/billing", "billing=safepay")); await p.waitForTimeout(300);
  check(await p.getByText("Rs 1,999 · Premium (monthly)").isVisible() && (await p.getByRole("link", { name: /Invoice INV-2026-000002/ }).getAttribute("href")) === "/invoices/INV-2026-000002", "billing: payment history with invoice link");
  check(await p.getByText("Failed").first().isVisible() && await p.getByText(/Card declined/).isVisible(), "billing: failed payment shown with reason");
  check(await p.getByText("AI tools used this month").isVisible(), "billing: usage stats (AI usage shown, no limit)");
  await p.goto(url("/dashboard/billing", "billing=free")); await p.waitForTimeout(300);
  check(await p.getByText("1 of 1").isVisible() && (await p.getByRole("link", { name: /^Upgrade$/ }).first().getAttribute("href")) === "/checkout?plan=premium", "billing: Free shows limits and Upgrade");
  // Invoice
  await p.goto(url("/invoices/detail")); await p.waitForTimeout(300);
  const inv = await p.locator("article").innerText();
  check(/INV-2026-000001/.test(inv) && /Rs 1,999/.test(inv) && /Ayesha Khan/.test(inv) && /1234567-8/.test(inv), "invoice: number, amount, customer and seller tax id");
  await ctx.close();
  await browser.close();
  console.log(results.filter((r) => !r.startsWith("PASS")).join("\n"));
  console.log(`\n${results.length - problems.length} passed, ${problems.length} failed`);
})().catch((e) => { console.error(e); process.exit(1); });
