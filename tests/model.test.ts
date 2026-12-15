import { describe, expect, test } from "vitest";
import { placeLabels, scale, ticks } from "../src/layout.ts";
import { COMPANIES, convert, filingLink, FILED_RATE, groupMargin, growth, margin, money, toCsv } from "../src/model.ts";

const by = (t: string) => COMPANIES.find((c) => c.ticker === t)!;

describe("data", () => {
  test("has all 15 companies, with plausible figures", () => {
    expect(COMPANIES).toHaveLength(15);
    for (const c of COMPANIES) {
      expect(growth(c), c.name).toBeGreaterThan(-20);
      expect(growth(c), c.name).toBeLessThan(40);
      expect(margin(c), c.name).toBeGreaterThan(0);
      expect(margin(c), c.name).toBeLessThan(60);
      expect(c.source).toMatch(/^https:\/\//);
      if (c.market === "IN") expect(c.revenue.page, c.name).toBeGreaterThan(0);
    }
  });
  // Typed in from the filings, not copied from the data file.
  test.each([
    ["INFY", 1_786_500, 294_400],
    ["TCS", 2_670_210, 492_100],
    ["WIPRO", 926_240, 131_974],
    ["LTM", 423_076, 50_181],
    ["RELIANCE", 10_756_750, 807_750],
    ["ITC", 899_133.3, 206_894.7],
    ["AAPL", 478_834, 132_175],
  ])("%s matches its filing", (t, revenue, profit) => {
    expect(by(t).revenue.latest).toBeCloseTo(revenue, 0);
    expect(by(t).profit.latest).toBeCloseTo(profit, 0);
  });
  test("ITC's previous profit is continuing operations only", () => {
    expect(margin(by("ITC"), "previous")).toBeCloseTo(24.2, 1);
    expect(by("ITC").note).toContain("discontinued");
  });
});

describe("calculations", () => {
  test("currency conversion goes both ways and leaves own currency alone", () => {
    expect(convert(94.835, "IN", "USD", FILED_RATE)).toBeCloseTo(1);
    expect(convert(1, "US", "INR", FILED_RATE)).toBeCloseTo(94.835);
    expect(convert(5, "IN", "INR", 1)).toBe(5);
  });
  test("money is written the way each country writes it", () => {
    expect(money(74_183, "USD")).toBe("$74.2 billion");
    expect(money(2_670_210, "INR")).toBe("₹2.67 lakh crore");
    expect(money(926_240, "INR")).toBe("₹92,600 crore");
  });
  test("group margin weights by size and refuses to mix currencies", () => {
    const [a, b] = [by("ACN"), by("CTSH")];
    expect(groupMargin([a, b])).toBeCloseTo(((8367.056 + 2230) / (74183.445 + 21108)) * 100);
    expect(() => groupMargin([a, by("INFY")])).toThrow();
  });
  test("filing links open at the page", () => {
    expect(filingLink(by("TCS"), 168)).toMatch(/\.pdf#page=168$/);
    expect(filingLink(by("AAPL"), null)).toMatch(/\.htm$/);
  });
  test("CSV has a row per company and quotes commas", () => {
    const csv = toCsv([by("ITC")]);
    expect(csv.split("\r\n")).toHaveLength(3);
    expect(csv).toContain('"The previous');
  });
});

describe("layout", () => {
  test("ticks are round and cover the range", () => {
    expect(ticks(0, 18, 4)).toEqual([0, 5, 10, 15, 20]);
    expect(ticks(-3, 11, 3)).toEqual([-5, 0, 5, 10, 15]);
  });
  test("scale maps ends to ends", () => {
    const s = scale(0, 10, 100, 0);
    expect([s(0), s(5), s(10)]).toEqual([100, 50, 0]);
  });
  test("labels avoid each other and the edge, or are left out", () => {
    const plot = { x0: 0, x1: 200, y0: 0, y1: 200 };
    const [a, b] = placeLabels([{ x: 190, y: 100, width: 60 }, { x: 185, y: 120, width: 60 }], plot);
    expect(a?.anchor).toBe("end");
    expect(b?.anchor).toBe("end");
    expect(placeLabels([{ x: 50, y: 50, width: 500 }], plot)).toEqual([null]);
  });
});
