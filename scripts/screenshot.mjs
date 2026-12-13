/**
 * Captures README screenshots from a running DomainScore instance.
 *
 *   npm run build && npm start
 *   npm run shots
 *
 * Uses a locally installed Edge or Chrome, so no browser download is needed.
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const OUT_DIR = "docs/screenshots";

async function waitForServer(url) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Not up yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Server at ${url} did not become ready.`);
}

async function launchBrowser() {
  for (const channel of ["msedge", "chrome"]) {
    try {
      return await chromium.launch({ channel });
    } catch {
      // Try the next installed browser.
    }
  }
  throw new Error("Could not launch Edge or Chrome.");
}

async function loadDemo(page) {
  await page.getByRole("button", { name: /view sample report/i }).click();
  await page.locator("#report").waitFor({ state: "visible" });
  await page.waitForTimeout(900);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await waitForServer(BASE_URL);

  // Hero.
  {
    const browser = await launchBrowser();
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1.5,
    });
    await page.goto(BASE_URL, { waitUntil: "load" });
    await page.waitForTimeout(900);
    await page.screenshot({
      path: `${OUT_DIR}/hero.png`,
      animations: "disabled",
    });
    console.log(`Captured hero -> ${OUT_DIR}/hero.png`);
    await browser.close();
  }

  // Report header and category breakdown.
  {
    const browser = await launchBrowser();
    const page = await browser.newPage({
      viewport: { width: 1280, height: 1080 },
      deviceScaleFactor: 1.5,
    });
    await page.goto(BASE_URL, { waitUntil: "load" });
    await page.waitForTimeout(500);
    await loadDemo(page);
    await page.locator("#report").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({
      path: `${OUT_DIR}/report.png`,
      animations: "disabled",
    });
    console.log(`Captured report -> ${OUT_DIR}/report.png`);
    await browser.close();
  }

  // Full page with demo results.
  {
    const browser = await launchBrowser();
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
      deviceScaleFactor: 1,
    });
    await page.goto(BASE_URL, { waitUntil: "load" });
    await page.waitForTimeout(500);
    await loadDemo(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `${OUT_DIR}/full-page.png`,
      fullPage: true,
      animations: "disabled",
    });
    console.log(`Captured full page -> ${OUT_DIR}/full-page.png`);
    await browser.close();
  }

  // Mobile.
  {
    const browser = await launchBrowser();
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto(BASE_URL, { waitUntil: "load" });
    await page.waitForTimeout(900);
    await page.screenshot({
      path: `${OUT_DIR}/mobile.png`,
      animations: "disabled",
    });
    console.log(`Captured mobile -> ${OUT_DIR}/mobile.png`);
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
