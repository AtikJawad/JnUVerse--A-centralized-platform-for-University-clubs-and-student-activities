import { useRef, useState } from "react";
import { ChartTooltip } from "./ChartFrame";
import { GRID, SURFACE, TEXT_PRIMARY, TEXT_SECONDARY, niceTicks } from "./chartTheme";
import useChartWidth from "./useChartWidth";

const H = 240;
const PAD = { top: 22, right: 8, bottom: 30, left: 36 };

/** Column path: square at the baseline, 4px rounded data end (top). */
function columnPath(x, y, w, h) {
  if (h <= 0) return "";
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

/**
 * GroupedColumnChart — walkthrough screen 27 (Anik: grouped columns instead of a two-point line)
 *
 * Two or three series side by side per category (e.g. Registered and Attended per month). Follows the
 * data-viz method like the other charts: categorical slots in fixed order (pass SERIES colors), columns
 * ≤ 24px wide with a 2px surface gap between neighbours, 4px rounded data ends on one baseline, hairline
 * gridlines at clean ticks, the value on each cap, and one hover/focus tooltip per category whose hit area
 * covers the whole band. Identity is never color alone: ChartFrame shows the legend and a table view.
 *
 * @param {string[]} labels - Category labels (x axis), in order
 * @param {Array<{key: string, name: string, color: string, values: number[]}>} series
 * @param {(v: number) => string} [format]
 * @param {string} ariaLabel - Chart summary for screen readers
 */
export default function GroupedColumnChart({ labels, series, format = (v) => String(v), ariaLabel }) {
  const containerRef = useRef(null);
  const [tip, setTip] = useState(null);
  const [active, setActive] = useState(null);
  const W = useChartWidth(containerRef);

  const all = series.flatMap((s) => s.values.map((v) => v || 0));
  const ticks = niceTicks(Math.max(...all, 1));
  const top = ticks[ticks.length - 1];
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const band = plotW / Math.max(labels.length, 1);
  const GAP = 2;
  const colW = Math.max(6, Math.min(24, (band * 0.6 - GAP * (series.length - 1)) / series.length));
  const groupW = colW * series.length + GAP * (series.length - 1);
  const yOf = (v) => PAD.top + plotH - (v / top) * plotH;

  const show = (e, i) => {
    const box = containerRef.current?.getBoundingClientRect();
    const target = e.currentTarget.getBoundingClientRect();
    if (!box) return;
    setActive(i);
    setTip({
      x: target.left - box.left + target.width / 2,
      y: target.top - box.top + 12,
      title: labels[i],
      rows: series.map((s) => ({ label: s.name, value: format(s.values[i] || 0), color: s.color })),
    });
  };
  const hide = () => {
    setTip(null);
    setActive(null);
  };

  return (
    <div ref={containerRef} className="relative w-full overflow-x-clip" onPointerLeave={hide}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block" role="img" aria-label={ariaLabel}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={yOf(t)} y2={yOf(t)} stroke={GRID} strokeWidth="1" />
            <text x={PAD.left - 8} y={yOf(t) + 4} textAnchor="end" fontSize="12" fill={TEXT_SECONDARY} style={{ fontVariantNumeric: "tabular-nums" }}>
              {t}
            </text>
          </g>
        ))}
        {labels.map((label, i) => {
          const cx = PAD.left + band * i + band / 2;
          const x0 = cx - groupW / 2;
          return (
            <g
              key={label}
              tabIndex={0}
              role="img"
              aria-label={`${label}: ${series.map((s) => `${format(s.values[i] || 0)} ${s.name.toLowerCase()}`).join(", ")}`}
              onPointerEnter={(e) => show(e, i)}
              onFocus={(e) => show(e, i)}
              onBlur={hide}
              className="outline-none"
            >
              {/* Hit area: the whole band, bigger than the marks */}
              <rect x={cx - band / 2} y={PAD.top} width={band} height={plotH} fill="transparent" />
              {active === i && <rect x={cx - band / 2 + 2} y={PAD.top} width={band - 4} height={plotH} fill={GRID} opacity="0.35" rx="4" />}
              {series.map((s, j) => {
                const v = s.values[i] || 0;
                const x = x0 + j * (colW + GAP);
                return (
                  <g key={s.key}>
                    <path d={columnPath(x, yOf(v), colW, (v / top) * plotH)} fill={s.color} stroke={SURFACE} strokeWidth="0" />
                    <text x={x + colW / 2} y={yOf(v) - 6} textAnchor="middle" fontSize="12" fontWeight="600" fill={TEXT_PRIMARY} style={{ fontVariantNumeric: "tabular-nums" }}>
                      {format(v)}
                    </text>
                  </g>
                );
              })}
              <text x={cx} y={H - 9} textAnchor="middle" fontSize="12" fill={TEXT_SECONDARY}>
                {label}
              </text>
            </g>
          );
        })}
        <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + plotH} y2={PAD.top + plotH} stroke={GRID} strokeWidth="1" />
      </svg>
      <ChartTooltip tip={tip} />
    </div>
  );
}
