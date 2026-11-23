const path = require("path");
const fs = require("fs");
const { chromium } = require(process.env.TOOLS_NODE_MODULES ? require("path").join(process.env.TOOLS_NODE_MODULES, "playwright") : "playwright");
const url = (q) => `file://${path.join(__dirname, "dist")}/index.html?page=${encodeURIComponent("/builder")}&q=${encodeURIComponent(q)}`;
const results = []; const check = (ok, l) => results.push(`${ok ? "PASS" : "FAIL"}  ${l}`);
const sentence = "Led cross-functional teams to deliver measurable outcomes for customers and stakeholders. ";
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  for (const [label, repeats, expectFit] of [["a little too long", 4, true], ["far too long", 40, false]]) {
    const p = await ctx.newPage();
    await p.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    await p.goto(url("template=heritage&as=pro")); await p.waitForTimeout(400);
    await p.getByLabel("Professional summary").fill(sentence.repeat(repeats).trim());
    await p.waitForTimeout(600);
    const note = (await p.getByText(/longer than one A4 page/).allInnerTexts())[0] ?? "";
    await p.locator("#download-pdf").first().click(); await p.waitForTimeout(600);
    const info = await p.evaluate(() => {
      const w = [...document.querySelectorAll("div")].find((d) => String(d.className).includes("print:block"));
      const page = w.firstElementChild; const r = page.getBoundingClientRect();
      const cut = [...page.querySelectorAll("*")].filter((c) => [...c.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) && c.getBoundingClientRect().bottom > r.bottom - 2).length;
      return { ts: page.style.getPropertyValue("--ts"), cut };
    });
    if (expectFit) {
      check(/slightly smaller text/.test(note), `${label}: editor says the PDF will use slightly smaller text ("${note.slice(0, 60)}")`);
      check(Number(info.ts) < 1 && Number(info.ts) >= 0.85 && info.cut === 0, `${label}: PDF text shrinks to ${info.ts} and nothing is cut off`);
    } else {
      check(/even with smaller text/.test(note), `${label}: editor warns to shorten the CV`);
      check(Number(info.ts) === 0.85, `${label}: PDF shrinks only to the 85% minimum (stays readable) (${info.ts})`);
    }
    await p.close();
  }
  await b.close();
  console.log(results.join("\n"));
})();
