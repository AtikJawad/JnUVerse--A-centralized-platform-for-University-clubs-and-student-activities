import { useState } from "react";
import { ORDINAL_5, SURFACE, TEXT_PRIMARY, TEXT_SECONDARY } from "./chartTheme";

/**
 * RatingDistribution — how many ratings at each star level, as a donut ring (walkthrough screen 28: Anik
 * asked for a different graph style and chose the ring out of three: stacked bar, dots, ring).
 *
 * The ring is split by star level with a small surface gap between segments and the average in the middle;
 * the list beside it gives every level's count and share, so nothing depends on color alone (the caller's
 * ChartFrame also offers a table view). Colors are the validated ordinal ramp ORDINAL_5 (1★ light → 5★ dark);
 * hovering a segment or a list row highlights both.
 *
 * @param {Array<{rating: number, count: number}>} distribution - one entry per star level 1..5
 * @param {number} total
 * @param {number|null} average
 * @param {number} [size] - ring size in px (200 on the report, smaller in the panel)
 */
const pct = (count, total) => (total ? Math.round((count / total) * 100) : 0);

function Legend({ rows, total, active, setActive }) {
  return (
    <ul className="flex flex-col gap-1.5 min-w-0 w-full sm:max-w-sm">
      {rows.map((r) => (
        <li
          key={r.rating}
          onPointerEnter={() => setActive?.(r.rating)}
          onPointerLeave={() => setActive?.(null)}
          className={`flex items-center gap-3 px-2 py-1 rounded-xl transition-colors ${active === r.rating ? "bg-surface-lavender/70" : ""}`}
        >
          <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: ORDINAL_5[r.rating - 1] }} />
          <span className="text-[14px] font-semibold w-14 shrink-0" style={{ color: TEXT_PRIMARY }}>
            {r.rating} {r.rating === 1 ? "star" : "stars"}
          </span>
          <span className="text-[14px] font-bold tabular-nums ml-auto" style={{ color: TEXT_PRIMARY }}>
            {r.count}
          </span>
          <span className="text-[13px] tabular-nums w-11 text-right" style={{ color: TEXT_SECONDARY }}>
            {pct(r.count, total)}%
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Ring segment path from angle a0 to a1 (radians, 0 = top, clockwise). */
function arc(cx, cy, rOuter, rInner, a0, a1) {
  const p = (r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = p(rOuter, a0);
  const [x1, y1] = p(rOuter, a1);
  const [x2, y2] = p(rInner, a1);
  const [x3, y3] = p(rInner, a0);
  return `M${x0},${y0} A${rOuter},${rOuter} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${rInner},${rInner} 0 ${large} 0 ${x3},${y3} Z`;
}

export default function RatingDistribution({ distribution, total, average, size = 200 }) {
  const [active, setActive] = useState(null);
  const rows = [...distribution].sort((a, b) => b.rating - a.rating); // 5★ first
  const label = `Ratings: ${rows.map((r) => `${r.rating} stars ${r.count}`).join(", ")}`;

  if (!total) return <p className="text-[14px] py-8 text-center" style={{ color: TEXT_SECONDARY }}>No ratings yet.</p>;

    const c = size / 2;
    const rOuter = size * 0.47;
    const rInner = size * 0.33;
    const gap = total > 1 ? 0.02 : 0; // ~2px surface gap between segments
    let a = 0;
    const segs = rows
      .filter((r) => r.count > 0)
      .map((r) => {
        const sweep = (r.count / total) * Math.PI * 2;
        const seg = { r, a0: a + gap / 2, a1: a + sweep - gap / 2 };
        a += sweep;
        return seg;
      });
    return (
      <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="mx-auto sm:mx-0 shrink-0" role="img" aria-label={label}>
          {segs.length === 1 ? (
            <circle cx={c} cy={c} r={(rOuter + rInner) / 2} fill="none" stroke={ORDINAL_5[segs[0].r.rating - 1]} strokeWidth={rOuter - rInner} />
          ) : (
            segs.map((s) => (
              <path
                key={s.r.rating}
                d={arc(c, c, rOuter, rInner, s.a0, s.a1)}
                fill={ORDINAL_5[s.r.rating - 1]}
                stroke={SURFACE}
                strokeWidth={active === s.r.rating ? 0 : 1}
                opacity={active && active !== s.r.rating ? 0.45 : 1}
                onPointerEnter={() => setActive(s.r.rating)}
                onPointerLeave={() => setActive(null)}
              />
            ))
          )}
          <text x={c} y={c + size * 0.03} textAnchor="middle" fontSize={Math.round(size * 0.17)} fontWeight="800" fill={TEXT_PRIMARY}>
            {average == null ? "—" : average.toFixed(1)}
          </text>
          <text x={c} y={c + size * 0.13} textAnchor="middle" fontSize="13" fill={TEXT_SECONDARY}>
            out of 5
          </text>
        </svg>
        <Legend rows={rows} total={total} active={active} setActive={setActive} />
      </div>
    );
}
