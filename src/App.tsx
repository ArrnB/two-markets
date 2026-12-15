import { useState } from "react";
import { GrowthMargin, Margins, Sizes } from "./charts.tsx";
import { COMPANIES, FILED_RATE, MARKETS, comparable, filingLink, groupMargin, growth, margin, money, toCsv, type Company, type Currency, type Market } from "./model.ts";

const sectors = [...new Set(COMPANIES.map((c) => c.sector))].sort();
const it = (m: Market) => COMPANIES.filter((c) => c.sector === "IT services" && c.market === m);
const list = (cs: Company[]) => new Intl.ListFormat("en").format(cs.map((c) => c.name));
const date = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function App() {
  const [sector, setSector] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [rateText, setRateText] = useState(String(FILED_RATE));
  const typed = Number(rateText);
  const rateOk = rateText.trim() !== "" && typed >= 1 && typed <= 1000;
  const rate = rateOk ? typed : FILED_RATE;
  const shown = COMPANIES.filter((c) => !sector || c.sector === sector);
  const [india, us] = [it("IN"), it("US")];

  return (
    <>
      <header className="lead">
        <p className="site">Two Markets</p>
        <h1>Four Indian IT firms keep more of each sale than two big US rivals</h1>
        <div className="hero">
          <p>
            <strong>₹{groupMargin(india).toFixed(1)}</strong>
            <span>
              <i className="dot IN" /> profit on every ₹100 of sales at {list(india)}
            </span>
          </p>
          <p>
            <strong>${groupMargin(us).toFixed(1)}</strong>
            <span>
              <i className="dot US" /> profit on every $100 of sales at {list(us)}
            </span>
          </p>
        </div>
        <p className="intro">
          Here are 15 large companies from the two countries, using the figures in their own annual filings. Every number links to its source.
        </p>
      </header>

      <form className="filters" onSubmit={(e) => e.preventDefault()}>
        <label>
          Sector
          <select value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="">All sectors</option>
            {sectors.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Show revenue in
          <select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            <option value="USD">US dollars</option>
            <option value="INR">Indian rupees</option>
          </select>
        </label>
        <label>
          Rupees per dollar
          <input inputMode="decimal" value={rateText} onChange={(e) => setRateText(e.target.value)} aria-invalid={!rateOk} aria-describedby="rate-note" />
        </label>
        <p id="rate-note" role="status">
          {rateOk ? (rate === FILED_RATE ? "Rate on 31 March 2026" : "Your own rate") : `Enter a number from 1 to 1000. Using ${FILED_RATE}.`}
        </p>
      </form>

      <main>
        <Margins companies={shown} />
        <GrowthMargin companies={shown} />
        <Sizes companies={shown} currency={currency} rate={rate} />
        <Table companies={shown} />
        <Method />
      </main>
    </>
  );
}

function Table({ companies }: { companies: Company[] }) {
  const download = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + toCsv(companies)], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "two-markets.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const own = (c: Company) => (c.market === "IN" ? "INR" : "USD") as Currency;
  const notes = companies.filter((c) => c.note);
  return (
    <section>
      <div className="table-head">
        <h2>Every figure, with its source</h2>
        <button onClick={download}>Download CSV</button>
      </div>
      <p className="subtitle">In each company's own currency. Amounts link to the filing, and Indian reports open at the page.</p>
      <div className="scroll" tabIndex={0} role="region" aria-label="Table of figures">
        <table>
          <thead>
            <tr>
              <th scope="col">Company</th>
              <th scope="col">Sector</th>
              <th scope="col">Year ended</th>
              <th scope="col">Revenue</th>
              <th scope="col">Growth</th>
              <th scope="col">Net profit</th>
              <th scope="col">Margin</th>
            </tr>
          </thead>
          <tbody>
            {companies.map((c) => (
              <tr key={c.ticker}>
                <th scope="row">
                  <i className={`dot ${c.market}`} role="img" aria-label={MARKETS[c.market]} /> {c.name}
                  {c.note && <sup>{notes.indexOf(c) + 1}</sup>}
                </th>
                <td>{c.sector}</td>
                <td>{date(c.yearEnd)}</td>
                <td>
                  <a href={filingLink(c, c.revenue.page)}>{money(c.revenue.latest, own(c))}</a>
                </td>
                <td>{growth(c).toFixed(1)}%</td>
                <td>
                  <a href={filingLink(c, c.profit.page)}>{money(c.profit.latest, own(c))}</a>
                </td>
                <td>{comparable(c) ? `${margin(c).toFixed(1)}%` : "Not comparable"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {notes.length > 0 && (
        <ol className="notes">
          {notes.map((c) => (
            <li key={c.ticker}>
              <b>{c.name}.</b> {c.note}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Method() {
  return (
    <section className="method">
      <h2>Reading these numbers fairly</h2>
      <ul>
        <li>This is 15 hand-picked companies, not a sample of either market. It says nothing about Indian or US companies in general.</li>
        <li>Years don't line up. The Indian companies close their books on 31 March, and the US ones at different times from December 2025 to September 2026.</li>
        <li>Indian companies report under Ind AS and US companies under US GAAP. The rules differ in places, so treat small gaps as ties.</li>
        <li>Growth is not adjusted for inflation or exchange rates. India's IT firms earn much of their revenue in dollars, so a weaker rupee raises their growth in rupees.</li>
        <li>Net profit is the share belonging to the company's own shareholders.</li>
        <li>
          US figures come from the machine-readable data filed with the SEC. Indian figures were read from the consolidated profit and loss statement in each annual report. The exchange rate is from page 5 of the{" "}
          <a href={filingLink(COMPANIES.find((c) => c.ticker === "RELIANCE")!, 5)}>Reliance annual report</a>.
        </li>
      </ul>
      <p>
        Figures were collected with <a href="https://github.com/ArrnB/filinglens">filinglens</a>. This is not investment advice.
      </p>
    </section>
  );
}
