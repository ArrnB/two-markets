// Pieces shared by the charts: measured width, tooltip, hit targets, legend.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MARKETS, type Company, type Market } from "./model.ts";

export function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current!;
    const o = new ResizeObserver(([e]) => setWidth(Math.round(e!.contentRect.width)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, width] as const;
}

export interface Tip {
  x: number;
  y: number;
  company: Company;
  rows: [value: string, label: string][];
}

/** Chart frame. `children` gets the current width and a way to show the tooltip. */
export function Chart(props: {
  title: string;
  subtitle: ReactNode;
  label: string;
  height: number;
  empty?: string | null;
  children: (width: number, hover: (tip: Tip | null) => void, active: Company | null) => ReactNode;
}) {
  const [ref, width] = useWidth();
  const [tip, setTip] = useState<Tip | null>(null);
  return (
    <section className="chart">
      <h2>{props.title}</h2>
      <p className="subtitle">{props.subtitle}</p>
      {!props.empty && <Legend />}
      <div className="plot" ref={ref} onKeyDown={(e) => e.key === "Escape" && setTip(null)}>
        {props.empty ? (
          <p className="empty">{props.empty}</p>
        ) : (
          width > 0 && (
            <svg width={width} height={props.height} role="group" aria-label={props.label} onPointerLeave={() => setTip(null)}>
              {props.children(width, setTip, tip?.company ?? null)}
            </svg>
          )
        )}
        {tip && !props.empty && (
          <div className="tip" style={{ left: Math.min(Math.max(tip.x, 110), Math.max(110, width - 110)), top: tip.y }}>
            <p>
              <i className={`dot ${tip.company.market}`} /> {tip.company.name}
            </p>
            {tip.rows.map(([value, label]) => (
              <p key={label}>
                <b>{value}</b> {label}
              </p>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** An invisible area, bigger than the mark, that shows the tooltip on hover, tap or keyboard focus. */
export function Hit({ tip, onTip, ...area }: { tip: Tip; onTip: (t: Tip | null) => void; x: number; y: number; width: number; height: number }) {
  return (
    <rect
      {...area}
      className="hit"
      tabIndex={0}
      role="img"
      aria-label={`${tip.company.name}, ${MARKETS[tip.company.market]}: ${tip.rows.map((r) => `${r[1]} ${r[0]}`).join(", ")}`}
      onPointerEnter={() => onTip(tip)}
      onPointerDown={() => onTip(tip)}
      onFocus={() => onTip(tip)}
      onBlur={() => onTip(null)}
    />
  );
}

export function Legend() {
  return (
    <ul className="legend">
      {(Object.keys(MARKETS) as Market[]).map((m) => (
        <li key={m}>
          <i className={`dot ${m}`} /> {MARKETS[m]}
        </li>
      ))}
    </ul>
  );
}
