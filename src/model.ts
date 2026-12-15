// The numbers behind every chart. No drawing in here.
import raw from "./data.json";

export type Market = "IN" | "US";
export type Currency = "USD" | "INR";

export interface Figure {
  previous: number;
  latest: number;
  /** PDF page the figure was read from; null for machine-tagged SEC data. */
  page: number | null;
}

export interface Company {
  ticker: string;
  name: string;
  market: Market;
  sector: string;
  yearEnd: string;
  source: string;
  /** Millions of the company's own currency. */
  revenue: Figure;
  profit: Figure;
  note?: string;
}

export const COMPANIES = raw as Company[];
export const MARKETS: Record<Market, string> = { IN: "India", US: "United States" };
/** Reliance Industries annual report 2025-26, PDF page 5: rate on 31 March 2026. */
export const FILED_RATE = 94.835;

export const margin = (c: Company, year: "previous" | "latest" = "latest") => (c.profit[year] / c.revenue[year]) * 100;
export const growth = (c: Company) => (c.revenue.latest / c.revenue.previous - 1) * 100;

/** Banks count revenue differently in the two countries, so their margins can't be compared. */
export const comparable = (c: Company) => c.sector !== "Banking";

export function convert(millions: number, from: Market, to: Currency, rate: number): number {
  const own: Currency = from === "IN" ? "INR" : "USD";
  if (own === to) return millions;
  return to === "INR" ? millions * rate : millions / rate;
}

/** $74.2 billion, or ₹2.67 lakh crore. Takes millions. */
export function money(millions: number, currency: Currency): string {
  const digits = (n: number) => n.toLocaleString("en-US", { maximumSignificantDigits: 3 });
  if (currency === "USD") return `$${digits(millions / 1000)} billion`;
  const crore = millions / 10;
  return crore >= 100_000 ? `₹${digits(crore / 100_000)} lakh crore` : `₹${digits(crore)} crore`;
}

/** Profit as a share of sales for a whole group: total profit over total revenue, so big companies count for more. */
export function groupMargin(group: Company[]): number {
  const market = group[0]?.market;
  if (!market || group.some((c) => c.market !== market)) throw new Error("Group margin needs companies from one market");
  const sum = (f: (c: Company) => number) => group.reduce((n, c) => n + f(c), 0);
  return (sum((c) => c.profit.latest) / sum((c) => c.revenue.latest)) * 100;
}

/** Link to the filing, at the right page where it is a PDF. */
export const filingLink = (c: Company, page: number | null) => (page === null ? c.source : `${c.source}#page=${page}`);

export function toCsv(companies: Company[]): string {
  const cell = (v: string | number | null) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  const head = ["company", "market", "sector", "year_end", "currency", "revenue_previous_m", "revenue_latest_m", "profit_previous_m", "profit_latest_m", "growth_pct", "margin_pct", "source", "note"];
  const rows = companies.map((c) => [
    c.name, MARKETS[c.market], c.sector, c.yearEnd, c.market === "IN" ? "INR" : "USD",
    c.revenue.previous, c.revenue.latest, c.profit.previous, c.profit.latest,
    growth(c).toFixed(2), margin(c).toFixed(2), c.source, c.note ?? "",
  ]);
  return [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
