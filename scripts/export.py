"""Builds src/data.json from a filinglens database.

    python scripts/export.py ../filinglens/data/filinglens.sqlite

Amounts are stored in millions of the company's own currency.
"""

import json
import re
import sqlite3
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
TO_MILLIONS = {"USD million": 1, "INR crore": 10}

con = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
con.row_factory = sqlite3.Row
fixes = json.loads((HERE / "corrections.json").read_text())


def page_of(source: str) -> int | None:
    m = re.search(r"PDF page (\d+)", source)
    return int(m[1]) if m else None


def series(ticker: str, metric: str) -> dict:
    """The two latest years, oldest first."""
    rows = con.execute("SELECT * FROM facts WHERE ticker=? AND metric=? ORDER BY period", (ticker, metric)).fetchall()[-2:]
    if len(rows) != 2:
        raise SystemExit(f"{ticker}: expected two years of {metric}")
    scale = TO_MILLIONS[rows[0]["unit"]]
    return {
        "previous": round(rows[0]["value"] * scale, 3),
        "latest": round(rows[1]["value"] * scale, 3),
        "page": page_of(rows[1]["source"]),
        "period": rows[1]["period"],
    }


companies = []
for d in con.execute("SELECT * FROM documents ORDER BY name COLLATE NOCASE"):
    fix = fixes["figures"].get(d["ticker"], {})
    figures = {}
    for key, metric in (("revenue", "revenue"), ("profit", "net_profit")):
        if key in fix:
            scale = TO_MILLIONS[fix["unit"]]
            figures[key] = {"page": fix["page"], **{k: round(v * scale, 3) for k, v in fix[key].items()}}
        else:
            figures[key] = series(d["ticker"], metric)
    m = re.search(r"ended (\S+?)\)", figures["revenue"].pop("period", ""))
    figures["profit"].pop("period", None)
    # The Indian companies here all close their books on 31 March.
    year_end = m[1] if m else f"{d['fiscal_year'][2:]}-03-31"
    date.fromisoformat(year_end)
    companies.append(
        {
            "ticker": d["ticker"],
            "name": d["name"],
            "market": d["market"],
            "sector": d["sector"],
            "yearEnd": year_end,
            "source": d["source_url"],
            **figures,
            **({"note": fixes["notes"][d["ticker"]]} if d["ticker"] in fixes["notes"] else {}),
        }
    )

out = HERE.parent / "src" / "data.json"
out.write_text(json.dumps(companies, indent=2, ensure_ascii=False) + "\n")
print(f"{len(companies)} companies -> {out}")
