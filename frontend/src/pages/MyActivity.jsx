import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { analyticsAPI, dashboardAPI, extractErrorMessage } from "../services/api";
import { ActivityRing, SERIES } from "../components/charts";
import { formatCount, formatPercent } from "../utils/format";
import HandIcon from "../components/HandIcon";
import { WHITE_TILE, textOnly } from "../utils/iconTile";

/**
 * MyActivity — Week 8 Stage 6 (`/my-activity`, students only)
 *
 * Report 4: the student's own activity (GET /api/analytics/student-activity/).
 * No Stitch screen exists; the page uses the Stitch student-dashboard patterns (eyebrow-dot section
 * header, white rounded-3xl cards with tinted icon squircles, 4rem section rhythm).
 * Walkthrough screen 17: the score is an animated ring with the score in the middle and a legend that
 * prints each part's amount and share; beside it the activity level, a meter to the next level and one
 * tip picked from the student's own numbers. The stat tiles below double as the table view.
 */

const CARD = "bg-surface-white rounded-3xl p-6 shadow-[0_4px_24px_rgba(43,52,185,0.04)]";
const RATE_LINK = "/dashboard#rate-events";

// Activity levels by score: 0-4, 5-9, 10 and up
const LEVELS = [
  { min: 0, name: "Getting started", icon: "eco", chip: "bg-emerald-100 text-emerald-800" },
  { min: 5, name: "Active", icon: "bolt", chip: "bg-sky-100 text-primary-container" },
  { min: 10, name: "Very active", icon: "local_fire_department", chip: "bg-orange-100 text-orange-700" },
];

function levelFor(score) {
  const index = LEVELS.reduce((found, level, i) => (score >= level.min ? i : found), 0);
  const next = LEVELS[index + 1] || null;
  const from = LEVELS[index].min;
  return {
    ...LEVELS[index],
    next,
    toNext: next ? next.min - score : 0,
    progress: next ? (score - from) / (next.min - from) : 1,
  };
}

// One tip, picked from the student's own numbers (first match wins)
function tipFor(a, toRate) {
  if (!a.clubs_joined) {
    return { icon: "groups", text: "Join your first club. Every club you join adds a point.", to: "/clubs", cta: "Explore clubs" };
  }
  if (toRate > 0) {
    return {
      icon: "star",
      text: `You have ${toRate} ${toRate === 1 ? "event" : "events"} to rate. Every rating adds a point.`,
      to: RATE_LINK,
      cta: "Rate now",
    };
  }
  if (!a.events_registered) {
    return {
      icon: "event",
      text: "Register for an event. When the club marks you present, you earn a point.",
      to: "/events",
      cta: "Find events",
    };
  }
  if (typeof a.attendance_rate === "number" && a.attendance_rate < 50) {
    return {
      icon: "how_to_reg",
      text: "You missed some events you registered for. Going to them adds points.",
      to: "/events?tab=registered",
      cta: "My registrations",
    };
  }
  return { icon: "explore", text: "Nice work. Try a club outside your usual interests.", to: "/clubs", cta: "Explore clubs" };
}

function LevelPanel({ score, tip }) {
  const level = levelFor(score);
  return (
    <div className="h-full rounded-3xl bg-surface-lavender/60 p-6 flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="text-[11px] uppercase tracking-wider font-bold text-text-muted">Your level</span>
        <span className={`self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[15px] font-bold ${level.chip}`}>
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {level.icon}
          </span>
          {level.name}
        </span>
      </div>

      {/* meter: progress inside the current level, same-hue track */}
      <div className="flex flex-col gap-2">
        <div
          className="h-2.5 rounded-full bg-[#D9DBF7] overflow-hidden"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(level.progress * 100)}
          aria-label={level.next ? `Progress to ${level.next.name}` : "Top level reached"}
        >
          <div
            className="h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none"
            style={{ width: `${Math.max(level.progress * 100, 4)}%`, backgroundColor: SERIES[0] }}
          />
        </div>
        <p className="text-[13px] text-text-muted">
          {level.next
            ? `${level.toNext} more ${level.toNext === 1 ? "point" : "points"} to ${level.next.name}`
            : "You reached the top level"}
        </p>
      </div>

      <div className="mt-auto rounded-2xl bg-surface-white p-4 flex gap-3">
        <span className="w-9 h-9 rounded-xl text-amber-800 flex items-center justify-center shrink-0 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
          <HandIcon name={tip.icon} className="w-[26px] h-[26px] text-[20px]" />
        </span>
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] uppercase tracking-wider font-bold text-text-muted">Tip</span>
          <p className="text-[14px] leading-5 text-on-surface">{tip.text}</p>
          <Link
            to={tip.to}
            className="self-start inline-flex items-center gap-1 min-h-6 py-1 text-xs font-bold text-primary hover:text-primary-hover hover:gap-1.5 transition-all"
          >
            {tip.cta}
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, iconClass, label, value, caption, to, cta }) {
  return (
    <div className={`${CARD} flex flex-col justify-between gap-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] uppercase tracking-wider font-bold text-text-muted">{label}</span>
          <span className="text-[32px] leading-10 font-extrabold tracking-tight text-on-surface">{value}</span>
          {caption && <span className="text-[13px] text-text-muted">{caption}</span>}
        </div>
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${WHITE_TILE} ${textOnly(iconClass)}`}>
          <HandIcon name={icon} className="w-9 h-9 text-[22px]" />
        </div>
      </div>
      {to && (
        <Link
          to={to}
          className="self-start inline-flex items-center gap-1 min-h-6 py-1 text-xs font-bold text-primary hover:text-primary-hover hover:gap-1.5 transition-all"
        >
          {cta}
          <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
        </Link>
      )}
    </div>
  );
}

export default function MyActivity() {
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toRate, setToRate] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    // events waiting for a rating come from the dashboard; if that call fails the page still works
    dashboardAPI
      .student()
      .then((res) => setToRate(res.data?.counts?.events_to_rate || 0))
      .catch(() => setToRate(0));
    try {
      const res = await analyticsAPI.studentActivity();
      setActivity(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load your activity."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const a = activity || {};
  const parts = [
    { key: "joined", label: "Clubs joined", value: a.clubs_joined || 0, color: SERIES[0] },
    { key: "attended", label: "Events attended", value: a.events_attended || 0, color: SERIES[1] },
    { key: "ratings", label: "Ratings given", value: a.ratings_given || 0, color: SERIES[2] },
  ];

  return (
    <div className="min-h-screen bg-canvas-base text-on-surface antialiased flex flex-col">
      <Navbar />

      <main className="w-full pt-20 flex-1">
        <div className="max-w-[1360px] w-full mx-auto px-5 md:px-10 lg:px-16 py-6 flex flex-col gap-16">
          {/* Stitch section header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                <span className="text-[11px] uppercase tracking-wider text-primary font-bold">Your activity report</span>
              </div>
              <h1 className="text-[32px] leading-10 sm:text-[44px] sm:leading-[52px] font-bold text-on-surface tracking-tight">
                Your campus activity.
              </h1>
              <p className="text-[15px] leading-6 text-text-muted mt-1">
                How involved you are in clubs and events at Jagannath University.
              </p>
            </div>
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 min-h-6 py-1 text-sm font-bold text-primary hover:text-primary-hover self-start sm:self-auto"
            >
              Your profile
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>

          {loading && !activity && (
            <div className="flex flex-col gap-6 animate-pulse" aria-label="Loading your activity">
              <div className="h-56 rounded-3xl bg-surface-lavender/60" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="h-36 rounded-3xl bg-surface-lavender/60" />
                <div className="h-36 rounded-3xl bg-surface-lavender/60" />
                <div className="h-36 rounded-3xl bg-surface-lavender/60" />
              </div>
            </div>
          )}

          {!loading && error && (
            <div className={`${CARD} flex flex-col items-center text-center gap-3 py-10`}>
              <span className="material-symbols-outlined text-[36px] text-error">warning</span>
              <p className="text-[15px] text-text-muted">{error}</p>
              <button
                type="button"
                onClick={load}
                className="px-6 py-2.5 rounded-full bg-primary-container text-on-primary text-sm font-medium shadow-sm hover:bg-primary-hover"
              >
                Retry
              </button>
            </div>
          )}

          {activity && (
            <>
              {/* Score ring + level and tip (walkthrough screen 17) */}
              <section
                className={`${CARD} sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch`}
                aria-label="Activity score"
              >
                <div className="lg:col-span-7 flex flex-col gap-5">
                  <div>
                    <h2 className="text-[20px] leading-7 font-bold text-on-surface">Where your score comes from</h2>
                    <p className="text-[13px] text-text-muted mt-0.5">
                      Each club joined, event attended and rating given adds one point.
                    </p>
                  </div>
                  <ActivityRing
                    parts={parts}
                    total={a.activity_score || 0}
                    totalLabel="Activity score"
                    ariaLabel={`Activity score ${a.activity_score}: ${parts.map((p) => `${p.label} ${p.value}`).join(", ")}`}
                  />
                </div>
                <div className="lg:col-span-5">
                  <LevelPanel score={a.activity_score || 0} tip={tipFor(a, toRate)} />
                </div>
              </section>

              {/* Stat cards (also the readable values of the bar above) */}
              <section aria-label="Activity details" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <StatCard
                  icon="verified_user"
                  iconClass="bg-sky-100 text-primary-container"
                  label="Clubs joined"
                  value={formatCount(a.clubs_joined)}
                  caption="Approved memberships"
                  to="/my-clubs"
                  cta="My clubs"
                />
                <StatCard
                  icon="favorite"
                  iconClass="bg-pink-100 text-pink-700"
                  label="Clubs followed"
                  value={formatCount(a.clubs_followed)}
                  caption="Not part of the score"
                  to="/clubs"
                  cta="Explore clubs"
                />
                <StatCard
                  icon="event_available"
                  iconClass="bg-purple-100 text-secondary"
                  label="Events registered"
                  value={formatCount(a.events_registered)}
                  caption="Current registrations"
                  to="/events?tab=registered"
                  cta="My registrations"
                />
                <StatCard
                  icon="how_to_reg"
                  iconClass="bg-orange-100 text-orange-700"
                  label="Events attended"
                  value={formatCount(a.events_attended)}
                  caption="Marked by the organizing club"
                />
                <StatCard
                  icon="percent"
                  iconClass="bg-emerald-100 text-emerald-800"
                  label="Attendance rate"
                  value={formatPercent(a.attendance_rate)}
                  caption="Attended ÷ registered events that have ended"
                />
                <StatCard
                  icon="star"
                  iconClass="bg-amber-100 text-amber-800"
                  label="Ratings given"
                  value={formatCount(a.ratings_given)}
                  caption={toRate > 0 ? "Ratings stay anonymous" : "Ratings stay anonymous · nothing to rate right now"}
                  to={toRate > 0 ? RATE_LINK : undefined}
                  cta="Rate recent events"
                />
              </section>
            </>
          )}
        </div>
      </main>

      <footer className="w-full bg-surface-container-low border-t border-border-subtle mt-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-text-muted">
            <p>© 2026 JnUVerse · A student project for Jagannath University</p>
            <p>
              Centralized Student &amp; Club Portal · <a href="https://www.streamlinehq.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-6 hover:text-primary underline-offset-2 hover:underline">Icons by Streamline</a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
