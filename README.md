# Two Markets

An interactive comparison of 15 Indian and US companies, using the figures in
their own annual filings. Every revenue and profit figure links to its source,
and the Indian reports open at the right page.

![The headline finding and the profit margin chart](docs/page.png)

**Stack:** React, TypeScript, Vite. The charts are plain SVG, with no chart library.
It is a static page with no server.

## What it shows

- Profit margin for each company, this year against last
- Revenue growth against margin
- Revenue in dollars or rupees, at an exchange rate you can change
- A table of every figure with its source, and a CSV download

The sector filter applies to every chart and the table.

## Where naive charts go wrong

The numbers were collected with [filinglens](https://github.com/ArrnB/filinglens),
then checked against the reports. Some would have misled if charted as they came:

- **ITC's profit did not fall 40%.** The previous year included ₹15,016 crore from
  discontinued operations, mostly a one-off gain. The page compares continuing
  operations and says so.
- **The two banks can't be compared on margin.** HDFC Bank's revenue is before
  interest paid and JPMorgan's is after it. They are left out of the margin charts.
- **LTIMindtree was missed by the automatic extraction.** Its figures were read from
  page 224 of its report.

Manual corrections are in [`scripts/corrections.json`](scripts/corrections.json),
each with its page number. The page also lists its limits: a hand-picked set of
companies, different year ends, and different accounting rules.

## Run it

```
npm install
npm run dev
```

```
npm test                       # calculations, and figures against the filings
npm run build && npm run e2e   # in a browser: filters, tooltips, overlapping labels
```

To rebuild `src/data.json` from a filinglens database:

```
python scripts/export.py path/to/filinglens.sqlite
```

Not investment advice.
