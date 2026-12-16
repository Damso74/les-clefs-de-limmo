// Après next build, avec playwright-core et Chrome disponibles. Données de démo locales uniquement.
const { chromium } = require("playwright-core");
const { spawn } = require("node:child_process");
const { setTimeout: sleep } = require("node:timers/promises");
const { mkdirSync, writeFileSync } = require("node:fs");
const assert = require("node:assert/strict");

const routes = {
  properties: "Nouveau bien", units: "Nouveau lot", tenants: "Nouveau locataire",
  applications: "Nouvelle candidature", leases: "Nouveau bail", payments: "Ajouter un paiement",
  maintenance: "Ajouter un travail", contracts: "Ajouter un contrat", documents: "Nouveau document",
};
const origin = "http://127.0.0.1:3167";
const out = "test-results/forms-mobile";

async function check(page, route, width) {
  const title = routes[route];
  await page.goto(origin + "/" + route);
  const dialog = page.getByRole("dialog", { name: title });
  const button = page.getByRole("button", { name: title, exact: true }).first();
  // Attendre l'hydratation Next avant l'ouverture de la modale.
  await page.waitForLoadState("networkidle");
  await button.click();
  await dialog.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await dialog.screenshot({ path: out + "/" + route + "-" + width + ".png", animations: "disabled" });
  const close = dialog.getByRole("button", { name: "Fermer", exact: true });
  assert.ok(await close.evaluate(el => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return width >= 44 && height >= 44 &&
      [4, height / 2, height - 4].every(y => el.contains(document.elementFromPoint(left + width / 2, top + y)));
  }), "Bouton de fermeture masqué ou trop petit");
  const result = await dialog.evaluate((modal) => {
    const form = modal.querySelector("form");
    const viewport = document.documentElement.clientWidth;
    const fields = [...form.querySelectorAll('input:not([type="checkbox"]):not([type="hidden"]), select, textarea')];
    const failures = [];
    for (const el of fields) {
      const { left, right, height } = el.getBoundingClientRect();
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (!el.labels?.[0]?.textContent.trim() || left < 0 || right > viewport || height < 44 || size < 16) {
        failures.push({ name: el.name, left, right, height, size });
      }
    }
    const overflow = form.parentElement.scrollWidth > form.parentElement.clientWidth;
    return { fields: fields.length, failures, overflow, viewport };
  });
  assert.equal(result.viewport, width);
  assert.ok(result.fields && !result.overflow && !result.failures.length, JSON.stringify(result));
  if (route === "tenants") {
    await dialog.locator('button[type="submit"]').click();
    const first = dialog.locator('[name="lastName"]');
    await dialog.locator('[name="lastName"][aria-invalid="true"]:focus').waitFor();
    assert.ok(await first.evaluate(el => document.getElementById(el.getAttribute("aria-describedby"))?.textContent.trim()));
    await dialog.screenshot({ path: out + "/tenant-error-" + width + ".png", animations: "disabled" });
  }
  if (width === 360) await close.tap();
  else await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  return result;
}

async function main() {
  mkdirSync(out, { recursive: true });
  const server = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", "3167"], { stdio: "inherit" });
  let browser;
  const report = [];
  try {
    for (let i = 0; i < 80; i++) {
      if (server.exitCode !== null) throw Error("Next n'a pas démarré");
      if (await fetch(origin + "/tenants").then(r => r.ok, () => false)) break;
      await sleep(250);
    }
    browser = await chromium.launch({ channel: "chrome" });
    for (const width of [360, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, locale: "fr-FR", isMobile: true, hasTouch: true, reducedMotion: "reduce", serviceWorkers: "block" });
      page.setDefaultTimeout(6000);
      await page.route("**/*", route => new URL(route.request().url()).origin === origin && route.request().method() === "GET" ? route.continue() : route.abort());
      for (const route of Object.keys(routes)) {
        try {
          report.push({ route, width, ...await check(page, route, width) });
        } catch (error) {
          console.error(route, width, error.message);
          report.push({ route, width, failed: true });
          process.exitCode = 1;
        }
      }
      await page.close();
    }
  } finally {
    server.kill();
    await browser?.close();
    writeFileSync(out + "/forms.json", JSON.stringify(report, null, 2));
    console.table(report);
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
