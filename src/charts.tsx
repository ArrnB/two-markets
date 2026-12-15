import { Chart, Hit, type Tip } from "./chart.tsx";
import { placeLabels, scale, ticks } from "./layout.ts";
import { comparable, convert, growth, margin, money, type Company, type Currency } from "./model.ts";

const pct = (n: number) => `${n.toFixed(1)}%`;
const signed = (n: number, unit: string) => `${n < 0 ? "−" : "+"}${Math.abs(n).toFixed(1)}${unit}`;
const ROW = 34;
const nameWidth = (w: number) => (w < 560 ? 118 : 190);
const short = (name: string) => name.replace("Tata Consultancy Services", "TCS").replace("Reliance Industries", "Reliance").replace("JPMorgan Chase", "JPMorgan").replace("Procter & Gamble", "P&G");
const onlyBanks = "Margins aren't shown for the banks, because the two count revenue differently. See their notes in the table.";

interface Props {
  companies: Company[];
}

export function Margins({ companies }: Props) {
  const rows = companies.filter(comparable).sort((a, b) => margin(b) - margin(a));
  const top = 8;
  const height = top + rows.length * ROW + 28;
  return (
    <Chart
      title="How much of each sale is profit"
      subtitle="Net profit as a share of revenue. The solid dot is the latest year and the ring is the year before."
      label="Net margin by company, previous and latest year"
      height={height}
      empty={rows.length ? null : onlyBanks}
    >
      {(width, onTip, active) => {
        const left = nameWidth(width);
        const all = rows.flatMap((c) => [margin(c), margin(c, "previous")]);
        const marks = ticks(0, Math.max(...all), width < 560 ? 3 : 5);
        const x = scale(0, marks.at(-1)!, left, width - 46);
        const bottom = top + rows.length * ROW;
        return (
          <>
            {marks.map((t) => (
              <g key={t}>
                <line className={t === 0 ? "axis" : "grid"} x1={x(t)} x2={x(t)} y1={top} y2={bottom} />
                <text className="tick" x={x(t)} y={bottom + 18} textAnchor="middle">
                  {t}%
                </text>
              </g>
            ))}
            {rows.map((c, i) => {
              const y = top + (i + 0.5) * ROW;
              const [was, now] = [margin(c, "previous"), margin(c)];
              const tip: Tip = { x: x(now), y: y - 12, company: c, rows: [[pct(now), "latest year"], [pct(was), "year before"], [signed(now - was, " points"), "change"]] };
              return (
                <g key={c.ticker} className={`${c.market} ${active && active !== c ? "faded" : ""}`}>
                  <text className="name" x={left - 14} y={y} textAnchor="end">
                    {width < 560 ? short(c.name) : c.name}
                  </text>
                  <line className="link" x1={x(was)} x2={x(now)} y1={y} y2={y} />
                  <circle className="ring" cx={x(was)} cy={y} r={4.5} />
                  <circle className="mark" cx={x(now)} cy={y} r={6} />
                  <text className="value" x={Math.max(x(now), x(was)) + 12} y={y}>
                    {pct(now)}
                  </text>
                  <Hit tip={tip} onTip={onTip} x={0} y={y - ROW / 2} width={width} height={ROW} />
                </g>
              );
            })}
          </>
        );
      }}
    </Chart>
  );
}

export function GrowthMargin({ companies }: Props) {
  const rows = companies.filter(comparable);
  const height = 420;
  return (
    <Chart
      title="Growing fast, or earning well?"
      subtitle="Growth is in each company's own currency. Higher means more profitable, further right means faster growing."
      label="Revenue growth against net margin"
      height={height}
      empty={rows.length ? null : onlyBanks}
    >
      {(width, onTip, active) => {
        const plot = { x0: 44, x1: width - 10, y0: 26, y1: height - 46 };
        const xt = ticks(Math.min(0, ...rows.map(growth)), Math.max(...rows.map(growth)), width < 560 ? 4 : 6);
        const yt = ticks(0, Math.max(...rows.map((c) => margin(c))), 5);
        const x = scale(xt[0]!, xt.at(-1)!, plot.x0, plot.x1);
        const y = scale(0, yt.at(-1)!, plot.y1, plot.y0);
        const points = rows.map((c) => ({ x: x(growth(c)), y: y(margin(c)), width: short(c.name).length * 7.4 }));
        const labels = placeLabels(points, plot);
        return (
          <>
            {yt.map((t) => (
              <g key={t}>
                <line className={t === 0 ? "axis" : "grid"} x1={plot.x0} x2={plot.x1} y1={y(t)} y2={y(t)} />
                <text className="tick" x={plot.x0 - 8} y={y(t)} textAnchor="end">
                  {t}%
                </text>
              </g>
            ))}
            {xt.map((t) => (
              <text key={t} className="tick" x={x(t)} y={plot.y1 + 18} textAnchor={t === xt.at(-1) ? "end" : "middle"}>
                {t}%
              </text>
            ))}
            <text className="tick" x={0} y={10}>
              Net margin
            </text>
            <text className="tick" x={plot.x1} y={plot.y1 + 38} textAnchor="end">
              Revenue growth
            </text>
            {rows.map((c, i) => {
              const p = points[i]!;
              const l = labels[i];
              const tip: Tip = { x: p.x, y: p.y - 12, company: c, rows: [[signed(growth(c), "%"), "revenue growth"], [pct(margin(c)), "net margin"]] };
              return (
                <g key={c.ticker} className={`${c.market} ${active && active !== c ? "faded" : ""}`}>
                  <circle className="mark" cx={p.x} cy={p.y} r={6} />
                  {l && (
                    <text className="name" x={l.x} y={l.y} textAnchor={l.anchor}>
                      {short(c.name)}
                    </text>
                  )}
                  <Hit tip={tip} onTip={onTip} x={p.x - 14} y={p.y - 14} width={28} height={28} />
                </g>
              );
            })}
          </>
        );
      }}
    </Chart>
  );
}

export function Sizes({ companies, currency, rate }: Props & { currency: Currency; rate: number }) {
  const value = (c: Company) => convert(c.revenue.latest, c.market, currency, rate);
  const rows = [...companies].sort((a, b) => value(b) - value(a));
  const banks = rows.some((c) => !comparable(c));
  return (
    <Chart
      title="Who is biggest"
      subtitle={
        <>
          Revenue in the latest year, at ₹{rate} to the dollar.
          {banks && " HDFC Bank's figure is before interest paid, so it looks larger next to JPMorgan than it is."}
        </>
      }
      label="Revenue by company"
      height={rows.length * ROW + 8}
    >
      {(width, onTip, active) => {
        const left = nameWidth(width);
        const room = currency === "INR" ? 124 : 94;
        const x = scale(0, value(rows[0]!), 0, width - left - room);
        return (
          <>
            {rows.map((c, i) => {
              const y = (i + 0.5) * ROW;
              const w = Math.max(x(value(c)), 2);
              const r = Math.min(4, w);
              const own = money(c.revenue.latest, c.market === "IN" ? "INR" : "USD");
              const tip: Tip = { x: left + w / 2, y: y - 12, company: c, rows: [[money(value(c), currency), "revenue"], [own, "as filed"], [signed(growth(c), "%"), "growth, own currency"]] };
              return (
                <g key={c.ticker} className={`${c.market} ${active && active !== c ? "faded" : ""}`}>
                  <text className="name" x={left - 14} y={y} textAnchor="end">
                    {width < 560 ? short(c.name) : c.name}
                  </text>
                  <path className="mark" d={`M${left},${y - 9}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${18 - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - r)}z`} />
                  <text className="value" x={left + w + 8} y={y}>
                    {money(value(c), currency)}
                  </text>
                  <Hit tip={tip} onTip={onTip} x={0} y={y - ROW / 2} width={width} height={ROW} />
                </g>
              );
            })}
            <line className="axis" x1={left} x2={left} y1={0} y2={rows.length * ROW} />
          </>
        );
      }}
    </Chart>
  );
}
