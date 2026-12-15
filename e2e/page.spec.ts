import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const SHOTS = process.env.SHOTS;
const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  await page.goto("/");
  await expect(page.locator("svg")).toHaveCount(3);
});
test.afterEach(() => expect(problems).toEqual([]));

for (const [name, width, scheme] of [["desktop", 1100, "light"], ["dark", 1100, "dark"], ["phone", 360, "light"]] as const) {
  test(`fits the screen: ${name}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // No chart text may stick out of its chart, or sit on other text.
    const bad = await page.evaluate(() => {
      const out: string[] = [];
      for (const svg of document.querySelectorAll("svg")) {
        const s = svg.getBoundingClientRect();
        const texts = [...svg.querySelectorAll("text")].map((t) => ({ t: t.textContent, r: t.getBoundingClientRect() }));
        texts.forEach((a, i) => {
          if (a.r.left < s.left - 1 || a.r.right > s.right + 1) out.push(`outside: ${a.t}`);
          for (const b of texts.slice(i + 1)) {
            if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 3 && b.r.top < a.r.bottom - 3) out.push(`overlap: ${a.t} / ${b.t}`);
          }
        });
      }
      return out;
    });
    expect(bad).toEqual([]);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
  });
}

test("the sector filter applies to every chart and the table", async ({ page }) => {
  await page.getByLabel("Sector").selectOption("IT services");
  await expect(page.locator("tbody tr")).toHaveCount(6);
  for (const name of ["Net margin by company", "Revenue growth against", "Revenue by company"]) {
    await expect(page.getByRole("group", { name }).locator(".hit")).toHaveCount(6);
  }
  await page.getByLabel("Sector").selectOption("Banking");
  await expect(page.getByText("Margins aren't shown for the banks")).toHaveCount(2);
  await expect(page.getByRole("cell", { name: "Not comparable" })).toHaveCount(2);
});

test("currency and rate change the revenue chart, and a bad rate is explained", async ({ page }) => {
  const chart = page.getByRole("group", { name: "Revenue by company" });
  await expect(chart).toContainText("$18.8 billion"); // Infosys: 178,650 crore / 94.835
  await page.getByLabel("Rupees per dollar").fill("80");
  await expect(chart).toContainText("$22.3 billion");
  await page.getByLabel("Rupees per dollar").fill("abc");
  await expect(page.getByText("Enter a number from 1 to 1000")).toBeVisible();
  await expect(chart).toContainText("$18.8 billion");
  await page.getByLabel("Show revenue in").selectOption("INR");
  await expect(chart).toContainText("₹1.79 lakh crore");
});

test("tooltips work by mouse and by keyboard", async ({ page }) => {
  const mark = page.getByRole("img", { name: /^Infosys, India: latest year 16.5%/ });
  await mark.hover();
  await expect(page.locator(".tip")).toContainText("16.5% latest year");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/tip.png` });
  await page.mouse.move(0, 0);
  await expect(page.locator(".tip")).toHaveCount(0);
  await mark.focus();
  await expect(page.locator(".tip")).toContainText("Infosys");
  await page.keyboard.press("Escape");
  await expect(page.locator(".tip")).toHaveCount(0);
});

test("CSV download matches the filter", async ({ page }) => {
  await page.getByLabel("Sector").selectOption("Big tech");
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download CSV" }).click()]);
  const csv = await readFile((await d.path())!, "utf8");
  expect(csv.trim().split("\r\n")).toHaveLength(3);
  expect(csv).toContain("Microsoft,United States,Big tech,2026-06-30,USD");
});
