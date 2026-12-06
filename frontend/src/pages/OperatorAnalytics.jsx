import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import HandIcon from "../components/HandIcon";
import ClubLogo from "../components/ClubLogo";
import { analyticsAPI, extractErrorMessage, fetchAllPages } from "../services/api";
import { BarChart, ChartFrame, GroupedColumnChart, SERIES } from "../components/charts";
import { formatCount, formatDhakaDate, formatMonth, formatPercent, formatRating } from "../utils/format";
import { WHITE_TILE } from "../utils/iconTile";

/**
 * OperatorAnalytics — how the club is doing (walkthrough screen 27, Anik's choices)
 *
 * One date filter for the whole page. "Your club": four dashboard-style cards, Registered and Attended per
 * month as grouped columns (with the note that attendance only counts ended events), the best rated event,
 * and the events list (a table on wide screens, small cards on a phone) with Download CSV. "How your club
 * compares": every club side by side with its hand-drawn logo, your club highlighted, and a line with your
 * rank for the chosen measure. Data: GET /api/analytics/my-club/ and /api/analytics/club-comparison/
 * (both take date_from / date_to on the event start date), GET /api/clubs/ for logos.
 * Backend rules: cancelled events don't count towards registrations, attendance or ratings; attendance
 * only counts events that have ended; seats filled only counts events with a seat limit.
 * Charts follow the data-viz method (components/charts/chartTheme.js: validated SERIES colors).
 */

const CARD = "bg-surface-white rounded-3xl shadow-[0_4px_24px_rgba(43,52,185,0.04)]";

const PRESETS = [
  { key: "all", label: "All time" },
  { key: "30", label: "Last 30 days" },
  { key: "90", label: "Last 90 days" },
  { key: "year", label: "This year" },
];

// YYYY-MM-DD in Asia/Dhaka
const dhakaDay = (date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

function presetRange(key) {
  const today = new Date();
  if (key === "30" || key === "90") {
    const from = new Date(today.getTime() - Number(key) * 24 * 60 * 60 * 1000);
    return { date_from: dhakaDay(from), date_to: dhakaDay(today) };
  }
  if (key === "year") return { date_from: `${dhakaDay(today).slice(0, 4)}-01-01`, date_to: dhakaDay(today) };
  return { date_from: "", date_to: "" };
}

/** "2026-11-01" → "Nov 1, 2026" */
const dayLabel = (ymd) => {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
};

const COMPARISON_METRICS = [
  { key: "registrations", label: "Registrations", noun: "registrations", format: (v) => formatCount(v), max: undefined },
  { key: "attendance_rate", label: "Attendance", noun: "attendance", format: (v) => formatPercent(v), max: 100 },
  { key: "average_rating", label: "Rating", noun: "average rating", format: (v) => formatRating(v), max: 5 },
];

const ordinal = (n) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

/** Ended / Happening now / Upcoming / Cancelled */
function eventStatus(e) {
  if (e.status === "cancelled") return { label: "Cancelled", cls: "bg-rose-50 text-rose-700" };
  if (e.is_completed) return { label: "Ended", cls: "bg-slate-100 text-slate-700" };
  if (e.starts_at && new Date(e.starts_at) <= new Date()) return { label: "Happening now", cls: "bg-emerald-50 text-emerald-800" };
  return { label: "Upcoming", cls: "bg-blue-50 text-blue-800" };
}

/** CSV cell: quoted, and protected against spreadsheet formulas (a value starting with = + - @). */
const csvCell = (value) => {
  let v = value == null ? "" : String(value);
  if (/^[=+\-@]/.test(v)) v = `'${v}`;
  return `"${v.replace(/"/g, '""')}"`;
};

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w) && !["and", "of", "the"].includes(w.toLowerCase()))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

function StatCard({ icon, iconClass, label, value, caption }) {
  return (
    <div className={`${CARD} p-6 flex items-start justify-between gap-4`}>
      <div className="flex flex-col gap-1 min-w-0">
        <span className="text-[12px] uppercase tracking-wider font-bold text-text-muted">{label}</span>
        <span className="text-[32px] leading-10 font-extrabold tracking-tight text-on-surface">{value}</span>
        <span className="text-[13px] text-text-muted">{caption}</span>
      </div>
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${WHITE_TILE} ${iconClass}`}>
        <HandIcon name={icon} className="w-9 h-9 text-[24px]" />
      </div>
    </div>
  );
}

function SectionTitle({ id, title, description }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 id={id} className="text-xl font-bold tracking-tight text-on-surface">
        {title}
      </h2>
      {description && <p className="text-[14px] text-text-muted">{description}</p>}
    </div>
  );
}

export default function OperatorAnalytics() {
  const { user } = useAuth();
  const [preset, setPreset] = useState("all");
  const [period, setPeriod] = useState({ date_from: "", date_to: "" });
  const [custom, setCustom] = useState({ date_from: "", date_to: "" });
  const [myClub, setMyClub] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");
  const [metric, setMetric] = useState("registrations");
  const requestRef = useRef(0);

  const load = useCallback(async (range) => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");
    setFilterError("");
    try {
      const [mine, compare] = await Promise.all([analyticsAPI.myClub(range), analyticsAPI.clubComparison(range)]);
      if (requestId !== requestRef.current) return;
      setMyClub(mine.data);
      setComparison(compare.data);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      const data = err.response?.data;
      if (err.response?.status === 400 && data) {
        setFilterError([data.date_from, data.date_to, data.detail].flat().filter(Boolean).join(" "));
      } else {
        setError(extractErrorMessage(err, "Please check your connection and try again."));
      }
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(period);
  }, [load, period]);

  // logos for the comparison (the report's club has no logo field)
  useEffect(() => {
    fetchAllPages("/api/clubs/")
      .then(setClubs)
      .catch(() => setClubs([]));
  }, []);
  const logoBySlug = useMemo(() => Object.fromEntries(clubs.map((c) => [c.slug, c.logo])), [clubs]);

  const choosePreset = (key) => {
    setPreset(key);
    const range = presetRange(key);
    setCustom(range);
    setPeriod(range);
  };

  const applyCustom = (e) => {
    e.preventDefault();
    if (custom.date_from && custom.date_to && custom.date_from > custom.date_to) {
      setFilterError("The end date can't be before the start date.");
      return;
    }
    setPreset("custom");
    setPeriod({ ...custom });
  };

  const summary = myClub?.summary || {};
  const monthly = myClub?.monthly || [];
  const events = myClub?.events || [];

  const comparisonMetric = COMPARISON_METRICS.find((m) => m.key === metric);
  const comparisonBars = useMemo(() => {
    const rows = comparison?.clubs || [];
    return rows
      .map((row) => ({
        key: row.club?.slug || row.club?.id,
        label: row.is_mine ? `${row.club?.name} (you)` : row.club?.name,
        value: typeof row[metric] === "number" ? row[metric] : 0,
        display: comparisonMetric.format(row[metric]),
        highlight: row.is_mine,
        hasValue: typeof row[metric] === "number",
        leading: (
          <ClubLogo
            src={logoBySlug[row.club?.slug]}
            name={row.club?.name}
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-[11px] font-bold text-primary ${WHITE_TILE} ${row.is_mine ? "ring-2 ring-primary/40" : ""}`}
          >
            {initials(row.club?.name)}
          </ClubLogo>
        ),
      }))
      .sort((a, b) => Number(b.hasValue) - Number(a.hasValue) || b.value - a.value || a.label.localeCompare(b.label));
  }, [comparison, metric, comparisonMetric, logoBySlug]);

  const rankLine = useMemo(() => {
    const ranked = comparisonBars.filter((b) => b.hasValue);
    const mine = comparisonBars.find((b) => b.highlight);
    if (!mine) return "";
    if (!mine.hasValue) {
      return metric === "average_rating"
        ? "Your club has no ratings in this period yet."
        : "Your club has no ended events with attendance in this period yet.";
    }
    // equal values share a place
    const place = ranked.filter((b) => b.value > mine.value).length + 1;
    return `You're ${ordinal(place)} of ${ranked.length} clubs for ${comparisonMetric.noun}.`;
  }, [comparisonBars, metric, comparisonMetric]);

  const downloadCsv = () => {
    const header = ["Event", "Date", "Status", "Registered", "Seats", "Seats filled %", "Attended", "Attendance %", "Rating", "Ratings"];
    const lines = events.map((e) => [
      e.title,
      formatDhakaDate(e.starts_at),
      eventStatus(e).label,
      e.registered,
      e.capacity ?? "No limit",
      e.fill_rate ?? "",
      e.is_completed ? e.attended : "",
      e.attendance_rate ?? "",
      e.average_rating == null ? "" : formatRating(e.average_rating),
      e.rating_count,
    ]);
    const csv = [header, ...lines].map((l) => l.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([String.fromCharCode(0xfeff) + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${user?.club?.slug || "club"}-events-${preset === "all" ? "all-time" : `${period.date_from || "start"}-to-${period.date_to || "today"}`}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const pillClass = (on) =>
    `h-9 px-3.5 rounded-full text-[13px] font-semibold transition-colors ${
      on ? "bg-primary text-white hover:bg-primary-hover" : "text-on-surface-variant hover:text-primary hover:bg-surface-lavender"
    }`;

  const clubName = myClub?.club?.name || user?.club?.name || "Your club";

  return (
    <div className="min-h-screen bg-surface-lavender/30 text-on-surface flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16 flex flex-col gap-8">
        {/* Header */}
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl sm:text-[34px] font-extrabold tracking-tight text-on-surface">Analytics</h1>
          <p className="text-[15px] text-text-muted">
            {clubName} · {formatCount(summary.followers)} followers · {formatCount(summary.members)} members
          </p>
        </div>

        {/* One date filter for the whole page */}
        <section className={`${CARD} p-4 sm:p-5 flex flex-col gap-2`} aria-label="Date filter">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-1 p-1 rounded-full bg-surface-lavender/60" role="group" aria-label="Time period">
              {PRESETS.map((p) => (
                <button key={p.key} type="button" onClick={() => choosePreset(p.key)} aria-pressed={preset === p.key} className={pillClass(preset === p.key)}>
                  {p.label}
                </button>
              ))}
            </div>
            <form onSubmit={applyCustom} className="flex flex-wrap items-center gap-2 text-[13px] text-text-muted">
              <label className="flex items-center gap-1.5">
                From
                <input
                  type="date"
                  value={custom.date_from}
                  onChange={(e) => setCustom({ ...custom, date_from: e.target.value })}
                  className="h-9 text-[13px] bg-surface-white border border-border-subtle rounded-full px-3 text-on-surface hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </label>
              <label className="flex items-center gap-1.5">
                To
                <input
                  type="date"
                  value={custom.date_to}
                  onChange={(e) => setCustom({ ...custom, date_to: e.target.value })}
                  className="h-9 text-[13px] bg-surface-white border border-border-subtle rounded-full px-3 text-on-surface hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </label>
              <button type="submit" className={`${pillClass(preset === "custom")} ${preset === "custom" ? "" : "border border-border-subtle bg-surface-white"}`}>
                Apply
              </button>
            </form>
          </div>
          <p className="text-[13px] text-text-muted">
            {preset === "all"
              ? "Counting every event your club has run."
              : `Counting events that start between ${dayLabel(period.date_from) || "the beginning"} and ${dayLabel(period.date_to) || "today"}.`}
          </p>
          {filterError && (
            <p className="text-[13px] text-error" role="alert">
              {filterError}
            </p>
          )}
        </section>

        {!myClub && loading && (
          <div className="flex flex-col gap-4 animate-pulse" aria-label="Loading analytics">
            <div className="h-32 bg-surface-white rounded-3xl" />
            <div className="h-72 bg-surface-white rounded-3xl" />
          </div>
        )}

        {error && (
          <div className={`${CARD} max-w-xl mx-auto p-8 text-center flex flex-col items-center gap-3`}>
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-rose-500`}>
              <HandIcon name="cloud_off" className="w-10 h-10 text-[28px]" />
            </div>
            <h2 className="text-xl font-bold text-on-surface">Couldn&apos;t load the analytics</h2>
            <p className="text-[15px] text-text-muted">{error}</p>
            <button
              type="button"
              onClick={() => load(period)}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-primary text-white text-[14px] font-semibold hover:bg-primary-hover transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              Try again
            </button>
          </div>
        )}

        {myClub && comparison && (
          // Refetch keeps the frame: previous render at reduced opacity while loading
          <div className={`flex flex-col gap-10 transition-opacity ${loading ? "opacity-50" : ""}`} aria-busy={loading}>
            {/* ---------------- Your club ---------------- */}
            <section className="flex flex-col gap-5" aria-labelledby="my-club-report">
              <SectionTitle
                id="my-club-report"
                title="Your club"
                description="Cancelled events don't count. Attendance only counts events that have ended."
              />

              {(summary.events_launched || 0) === 0 ? (
                /* screen 31: a club with no events yet gets one friendly card instead of dashes and empty boxes */
                <div className={`${CARD} p-8 sm:p-10 flex flex-col items-center text-center gap-3`}>
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-primary-container`}>
                    <HandIcon name="insights" className="w-10 h-10 text-[28px]" />
                  </div>
                  <h3 className="text-lg font-bold text-on-surface">
                    {preset === "all" ? "Your analytics start after your first event" : "No events in this period"}
                  </h3>
                  <p className="text-[15px] text-text-muted max-w-lg">
                    {preset === "all"
                      ? "Once you publish events, you'll see registrations, attendance and ratings here, month by month."
                      : "Try a longer period, or All time."}
                  </p>
                  {preset === "all" && (
                    <Link
                      to="/operator/events/new"
                      className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-primary text-white text-[14px] font-semibold hover:bg-primary-hover transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">add</span>
                      New event
                    </Link>
                  )}
                </div>
              ) : (
                <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
                <StatCard
                  icon="event"
                  iconClass="text-primary-container"
                  label="Events"
                  value={formatCount(summary.events_launched)}
                  caption={`${formatCount(summary.completed_events)} ended · ${formatCount(summary.cancelled_events)} cancelled`}
                />
                <StatCard
                  icon="groups"
                  iconClass="text-blue-600"
                  label="Registrations"
                  value={formatCount(summary.registrations)}
                  caption={summary.registration_rate == null ? "No seat limits set" : `${formatPercent(summary.registration_rate)} of seats filled`}
                />
                <StatCard
                  icon="how_to_reg"
                  iconClass="text-emerald-600"
                  label="Attendance"
                  value={formatPercent(summary.attendance_rate)}
                  caption={`${formatCount(summary.attended)} students came`}
                />
                <StatCard
                  icon="star"
                  iconClass="text-amber-500"
                  label="Rating"
                  value={summary.average_rating == null ? "—" : `★ ${formatRating(summary.average_rating)}`}
                  caption={`${formatCount(summary.rating_count)} ratings`}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <div className="lg:col-span-2 min-w-0">
                  <ChartFrame
                    title="Registered and attended by month"
                    subtitle="By the month each event starts"
                    legend={[
                      { label: "Registered", color: SERIES[0] },
                      { label: "Attended", color: SERIES[1] },
                    ]}
                    table={{
                      columns: [
                        { key: "month", label: "Month" },
                        { key: "events", label: "Events", align: "right" },
                        { key: "registrations", label: "Registered", align: "right" },
                        { key: "attended", label: "Attended", align: "right" },
                        { key: "rating", label: "Rating", align: "right" },
                      ],
                      rows: monthly.map((m) => ({
                        month: formatMonth(m.month),
                        events: formatCount(m.events_launched),
                        registrations: formatCount(m.registrations),
                        attended: formatCount(m.attended),
                        rating: formatRating(m.average_rating),
                      })),
                    }}
                  >
                    {monthly.length === 0 ? (
                      <p className="text-[14px] text-text-muted py-10 text-center">No events in this period.</p>
                    ) : (
                      <>
                        <GroupedColumnChart
                          labels={monthly.map((m) => formatMonth(m.month))}
                          series={[
                            { key: "registrations", name: "Registered", color: SERIES[0], values: monthly.map((m) => m.registrations) },
                            { key: "attended", name: "Attended", color: SERIES[1], values: monthly.map((m) => m.attended) },
                          ]}
                          format={(v) => formatCount(v)}
                          ariaLabel={`Registered and attended by month: ${monthly
                            .map((m) => `${formatMonth(m.month)} ${m.registrations} registered, ${m.attended} attended`)
                            .join("; ")}`}
                        />
                        <p className="flex items-start gap-2 text-[13px] text-text-muted">
                          <span className="material-symbols-outlined text-[18px] text-primary">info</span>
                          Attendance only counts events that have ended, so a month with upcoming events shows fewer attended.
                        </p>
                      </>
                    )}
                  </ChartFrame>
                </div>

                {/* Best rated event */}
                <div className={`${CARD} p-6 flex flex-col gap-3`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12px] uppercase tracking-wider font-bold text-text-muted">Best rated event</span>
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-amber-500`}>
                      <HandIcon name="star" className="w-8 h-8 text-[22px]" />
                    </div>
                  </div>
                  {myClub.best_rated_event ? (
                    <>
                      <span className="text-[16px] font-bold text-on-surface leading-snug">{myClub.best_rated_event.title}</span>
                      <span className="text-[34px] leading-10 font-extrabold tracking-tight text-on-surface">
                        ★ {formatRating(myClub.best_rated_event.average_rating)}
                      </span>
                      <span className="text-[13px] text-text-muted">from {formatCount(myClub.best_rated_event.rating_count)} ratings</span>
                      <Link
                        to={`/operator/events/${myClub.best_rated_event.id}/analytics`}
                        className="text-[14px] font-semibold text-primary hover:text-primary-hover inline-flex items-center gap-1 min-h-6 self-start"
                      >
                        Event report
                        <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                      </Link>
                    </>
                  ) : (
                    <p className="text-[14px] text-text-muted">No rated events in this period.</p>
                  )}
                </div>
              </div>

              {/* Events */}
              <div className={`${CARD} overflow-hidden`}>
                <div className="px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle">
                  <h3 className="text-[17px] font-bold text-on-surface">Events ({events.length})</h3>
                  <button
                    type="button"
                    onClick={downloadCsv}
                    disabled={events.length === 0}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-surface-white border border-border-subtle text-[13px] font-semibold text-on-surface hover:text-primary hover:bg-surface-lavender transition-colors disabled:opacity-50 disabled:pointer-events-none"
                  >
                    <span className="material-symbols-outlined text-[18px]">download</span>
                    Download CSV
                  </button>
                </div>
                {events.length === 0 ? (
                  <p className="px-6 py-8 text-[14px] text-text-muted">No events in this period.</p>
                ) : (
                  <>
                    {/* wide screens: table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[14px]">
                        <thead>
                          <tr className="bg-surface-lavender/40 text-text-muted text-[12px] uppercase tracking-wider">
                            <th scope="col" className="py-3 px-6 font-bold">Event</th>
                            <th scope="col" className="py-3 px-4 font-bold">Date</th>
                            <th scope="col" className="py-3 px-4 font-bold text-right">Registered</th>
                            <th scope="col" className="py-3 px-4 font-bold text-right">Seats filled</th>
                            <th scope="col" className="py-3 px-4 font-bold text-right">Attended</th>
                            <th scope="col" className="py-3 px-4 font-bold text-right">Attendance</th>
                            <th scope="col" className="py-3 pl-4 pr-6 font-bold text-right">Rating</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle">
                          {events.map((e) => {
                            const st = eventStatus(e);
                            return (
                              <tr key={e.id} className="hover:bg-surface-lavender/25 transition-colors">
                                <td className="py-3.5 px-6">
                                  <div className="flex flex-col items-start gap-1">
                                    <Link to={`/operator/events/${e.id}/analytics`} className="font-semibold text-on-surface hover:text-primary hover:underline">
                                      {e.title}
                                    </Link>
                                    <span className={`px-2 py-0.5 rounded-full text-[12px] font-semibold ${st.cls}`}>{st.label}</span>
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 text-text-muted whitespace-nowrap">{formatDhakaDate(e.starts_at)}</td>
                                <td className="py-3.5 px-4 text-right tabular-nums">
                                  {formatCount(e.registered)}
                                  {e.capacity ? <span className="text-text-muted"> / {e.capacity}</span> : null}
                                </td>
                                <td className="py-3.5 px-4 text-right tabular-nums">{formatPercent(e.fill_rate)}</td>
                                <td className="py-3.5 px-4 text-right tabular-nums">{e.is_completed ? formatCount(e.attended) : "—"}</td>
                                <td className="py-3.5 px-4 text-right tabular-nums">{formatPercent(e.attendance_rate)}</td>
                                <td className="py-3.5 pl-4 pr-6 text-right tabular-nums whitespace-nowrap">
                                  {e.average_rating == null ? "—" : `★ ${formatRating(e.average_rating)}`}
                                  <span className="text-text-muted"> ({formatCount(e.rating_count)})</span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* phone: small cards */}
                    <ul className="md:hidden divide-y divide-border-subtle">
                      {events.map((e) => {
                        const st = eventStatus(e);
                        return (
                          <li key={e.id} className="p-4 flex flex-col gap-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <Link to={`/operator/events/${e.id}/analytics`} className="inline-flex items-center min-h-6 text-[15px] font-bold text-on-surface hover:text-primary">
                                  {e.title}
                                </Link>
                                <p className="text-[13px] text-text-muted">{formatDhakaDate(e.starts_at)}</p>
                              </div>
                              <span className={`shrink-0 px-2 py-0.5 rounded-full text-[12px] font-semibold ${st.cls}`}>{st.label}</span>
                            </div>
                            <dl className="grid grid-cols-3 gap-2 text-center">
                              <div className="rounded-2xl bg-surface-lavender/40 py-2">
                                <dt className="text-[12px] text-text-muted">Registered</dt>
                                <dd className="text-[15px] font-bold tabular-nums">
                                  {formatCount(e.registered)}
                                  {e.capacity ? <span className="text-[13px] font-medium text-text-muted"> / {e.capacity}</span> : null}
                                </dd>
                              </div>
                              <div className="rounded-2xl bg-surface-lavender/40 py-2">
                                <dt className="text-[12px] text-text-muted">Attendance</dt>
                                <dd className="text-[15px] font-bold tabular-nums">{formatPercent(e.attendance_rate)}</dd>
                              </div>
                              <div className="rounded-2xl bg-surface-lavender/40 py-2">
                                <dt className="text-[12px] text-text-muted">Rating</dt>
                                <dd className="text-[15px] font-bold tabular-nums">{e.average_rating == null ? "—" : `★ ${formatRating(e.average_rating)}`}</dd>
                              </div>
                            </dl>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </div>
                </>
              )}
            </section>

            {/* ---------------- How your club compares ---------------- */}
            <section className="flex flex-col gap-5" aria-labelledby="comparison-report">
              <SectionTitle id="comparison-report" title="How your club compares" description="Every club on JnUVerse for the same period. Your club is highlighted." />
              <ChartFrame
                title={`${comparisonMetric.label} by club`}
                subtitle="Highest first. A dash means no ended or rated events yet."
                table={{
                  columns: [
                    { key: "club", label: "Club" },
                    { key: "launched", label: "Events", align: "right" },
                    { key: "completed", label: "Ended", align: "right" },
                    { key: "cancelled", label: "Cancelled", align: "right" },
                    { key: "registrations", label: "Registrations", align: "right" },
                    { key: "regRate", label: "Seats filled", align: "right" },
                    { key: "attended", label: "Attended", align: "right" },
                    { key: "attRate", label: "Attendance", align: "right" },
                    { key: "rating", label: "Rating", align: "right" },
                  ],
                  rows: (comparison.clubs || []).map((c) => ({
                    club: c.is_mine ? `${c.club?.name} (you)` : c.club?.name,
                    launched: formatCount(c.events_launched),
                    completed: formatCount(c.completed_events),
                    cancelled: formatCount(c.cancelled_events),
                    registrations: formatCount(c.registrations),
                    regRate: formatPercent(c.registration_rate),
                    attended: formatCount(c.attended),
                    attRate: formatPercent(c.attendance_rate),
                    rating: c.average_rating == null ? "—" : `${formatRating(c.average_rating)} (${c.rating_count})`,
                  })),
                }}
              >
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1 p-1 rounded-full bg-surface-lavender/60" role="group" aria-label="Compare by">
                      {COMPARISON_METRICS.map((m) => (
                        <button key={m.key} type="button" onClick={() => setMetric(m.key)} aria-pressed={metric === m.key} className={pillClass(metric === m.key)}>
                          {m.label}
                        </button>
                      ))}
                    </div>
                    {rankLine && (
                      <p className="inline-flex items-center gap-2 text-[14px] font-semibold text-on-surface">
                        <HandIcon name="insights" className="w-6 h-6 text-[20px] text-primary" />
                        {rankLine}
                      </p>
                    )}
                  </div>
                  <BarChart data={comparisonBars} emphasis max={comparisonMetric.max} format={comparisonMetric.format} valueLabel={comparisonMetric.label.toLowerCase()} />
                </div>
              </ChartFrame>
            </section>
          </div>
        )}
      </main>

      <footer className="w-full bg-surface-container-low border-t border-border-subtle mt-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-text-muted">
            <p>© 2026 JnUVerse · A student project for Jagannath University</p>
            <p>
              Centralized Student &amp; Club Portal ·{" "}
              <a href="https://www.streamlinehq.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-6 hover:text-primary underline-offset-2 hover:underline">
                Icons by Streamline
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
