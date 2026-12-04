import { useEffect, useState } from "react";
import { GRID, TEXT_PRIMARY, TEXT_SECONDARY } from "./chartTheme";

/**
 * ActivityRing: a ring split into a few parts with the total in the middle (walkthrough screen 17).
 *
 * Anik asked for a more modern graph than the tall segmented bar. The ring is read through its
 * legend, not by comparing angles: each legend row prints the part's amount and share, so close
 * values never have to be judged by eye. Parts are drawn in fixed series order with a small
 * surface gap; the ring draws itself in on first view (off for reduced motion). Hovering a part,
 * or hovering / focusing its legend row, lifts that part, dims the rest and shows its amount, name
 * and share in the middle of the ring (the middle is the tooltip, so nothing covers the ring).
 *
 * @param {Array<{key: string, label: string, value: number, color: string}>} parts
 * @param {number} total       the figure in the middle (the score)
 * @param {string} totalLabel  the label under it
 * @param {string} ariaLabel
 */
const SIZE = 216;
const STROKE = 22;
const RADIUS = (SIZE - STROKE) / 2 - 4; // room for the lifted part
const CIRC = 2 * Math.PI * RADIUS;
const GAP = 3; // px of surface between parts

export default function ActivityRing({ parts, total, totalLabel, ariaLabel }) {
  const [drawn, setDrawn] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const sum = parts.reduce((s, p) => s + (p.value || 0), 0);
  const visible = parts.filter((p) => p.value > 0);
  const single = visible.length === 1;

  let start = 0;
  const arcs = visible.map((p) => {
    const share = p.value / sum;
    const length = single ? CIRC : Math.max(share * CIRC - GAP, 1);
    const arc = { ...p, share, start, length };
    start += share * CIRC;
    return arc;
  });

  const activePart = parts.find((p) => p.key === active);

  const showTip = (key) => setActive(key);
  const clear = () => setActive(null);
  const activeShare = activePart && sum > 0 ? Math.round((activePart.value / sum) * 100) : 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
      <div
        className="relative shrink-0"
        style={{ width: SIZE, height: SIZE }}
        onPointerLeave={clear}
      >
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={ariaLabel}
          className="-rotate-90"
        >
          {sum === 0 && <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke={GRID} strokeWidth={STROKE} />}
          {arcs.map((a, i) => {
            const isActive = active === a.key;
            const dimmed = active && !isActive;
            return (
              <circle
                key={a.key}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={a.color}
                strokeWidth={isActive ? STROKE + 6 : STROKE}
                strokeDasharray={`${drawn ? a.length : 0} ${CIRC}`}
                strokeDashoffset={-a.start}
                onPointerEnter={() => showTip(a.key)}
                className="cursor-pointer motion-reduce:transition-none"
                style={{
                  opacity: dimmed ? 0.3 : 1,
                  transition: `stroke-dasharray 900ms cubic-bezier(.22,1,.36,1) ${i * 160}ms, stroke-width 200ms, opacity 200ms`,
                }}
              />
            );
          })}
        </svg>

        {/* the figure in the middle: the score, or the hovered part */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none"
          aria-live="polite"
        >
          <span
            className="text-[48px] leading-[52px] font-extrabold tracking-tight tabular-nums"
            style={{ color: TEXT_PRIMARY }}
          >
            {activePart ? activePart.value : total}
          </span>
          <span className="text-[12px] font-semibold max-w-[120px]" style={{ color: TEXT_SECONDARY }}>
            {activePart ? activePart.label : totalLabel}
          </span>
          {activePart && (
            <span className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-bold tabular-nums" style={{ color: TEXT_PRIMARY }}>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: activePart.color }} />
              {activeShare}%
            </span>
          )}
        </div>
      </div>

      {/* legend: names every part and prints its amount and share */}
      <ul className="w-full sm:max-w-sm flex flex-col gap-1.5" aria-label="What makes up your score">
        {parts.map((p) => {
          const share = sum > 0 ? Math.round((p.value / sum) * 100) : 0;
          return (
            <li key={p.key}>
              <button
                type="button"
                onPointerEnter={() => showTip(p.key)}
                onPointerLeave={clear}
                onFocus={() => showTip(p.key)}
                onBlur={clear}
                aria-label={`${p.label}: ${p.value}, ${share}% of your score`}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-colors hover:bg-surface-lavender/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  active === p.key ? "bg-surface-lavender/70" : ""
                }`}
              >
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                <span className="flex-1 text-[14px] font-medium" style={{ color: TEXT_PRIMARY }}>
                  {p.label}
                </span>
                <span className="text-[15px] font-bold tabular-nums" style={{ color: TEXT_PRIMARY }}>
                  {p.value}
                </span>
                <span className="w-10 text-right text-[12px] tabular-nums" style={{ color: TEXT_SECONDARY }}>
                  {share}%
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
